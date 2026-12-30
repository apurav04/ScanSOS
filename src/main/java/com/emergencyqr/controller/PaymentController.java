package com.emergencyqr.controller;

import com.emergencyqr.model.Profile;
import com.emergencyqr.service.ProfileService;
import com.emergencyqr.service.RazorpayService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
@CrossOrigin(origins = "*")
public class PaymentController {

    private static final int QR_PRICE_INR = 99;
    private static final int QR_PRICE_PAISE = QR_PRICE_INR * 100;

    @Autowired
    private ProfileService profileService;

    @Autowired
    private RazorpayService razorpayService;

    @GetMapping("/{profileId}/status")
    public ResponseEntity<Map<String, Object>> getPaymentStatus(@PathVariable UUID profileId) {
        Optional<Profile> profileOpt = profileService.getProfileById(profileId);
        if (profileOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Profile profile = profileOpt.get();
        boolean razorpayEnabled = razorpayService.isConfigured();

        Map<String, Object> body = new HashMap<>();
        body.put("profileId", profileId);
        body.put("qrUnlocked", profile.isQrUnlocked());
        body.put("amountInr", QR_PRICE_INR);
        body.put("amountPaise", QR_PRICE_PAISE);
        body.put("currency", "INR");
        body.put("planName", "ScanSOS Emergency QR Tag");
        body.put("mode", razorpayEnabled ? "razorpay" : "demo");
        if (razorpayEnabled) {
            body.put("keyId", razorpayService.getKeyId());
        }
        return ResponseEntity.ok(body);
    }

    @PostMapping("/{profileId}/create-order")
    public ResponseEntity<Map<String, Object>> createOrder(@PathVariable UUID profileId) {
        Optional<Profile> profileOpt = profileService.getProfileById(profileId);
        if (profileOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Profile profile = profileOpt.get();
        if (profile.isQrUnlocked()) {
            return ResponseEntity.ok(Map.of(
                    "alreadyUnlocked", true,
                    "qrUnlocked", true
            ));
        }

        boolean razorpayEnabled = razorpayService.isConfigured();
        String orderId;
        if (razorpayEnabled) {
            String receipt = "scansos_" + profileId.toString().replace("-", "").substring(0, 16);
            try {
                orderId = razorpayService.createOrder(QR_PRICE_PAISE, "INR", receipt);
            } catch (Exception e) {
                return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                        .body(Map.of("error", "Could not create Razorpay order. Check your Razorpay keys."));
            }
        } else {
            orderId = "order_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        }

        profile.setPaymentOrderId(orderId);
        profileService.saveProfile(profile);

        Map<String, Object> body = new HashMap<>();
        body.put("orderId", orderId);
        body.put("amount", QR_PRICE_PAISE);
        body.put("amountInr", QR_PRICE_INR);
        body.put("currency", "INR");
        body.put("mode", razorpayEnabled ? "razorpay" : "demo");
        if (razorpayEnabled) {
            body.put("keyId", razorpayService.getKeyId());
        }
        return ResponseEntity.ok(body);
    }

    @PostMapping("/{profileId}/verify")
    public ResponseEntity<Map<String, Object>> verifyPayment(
            @PathVariable UUID profileId,
            @RequestBody(required = false) Map<String, String> payload) {
        Optional<Profile> profileOpt = profileService.getProfileById(profileId);
        if (profileOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Profile profile = profileOpt.get();

        String orderId = payload != null ? payload.get("orderId") : null;
        String paymentId = payload != null ? payload.get("paymentId") : null;
        String signature = payload != null ? payload.get("signature") : null;

        if (razorpayService.isConfigured()) {
            if (orderId == null || paymentId == null || signature == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("success", false, "error", "Missing Razorpay payment details"));
            }
            if (!orderId.equals(profile.getPaymentOrderId())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("success", false, "error", "Order ID does not match this profile"));
            }
            if (!razorpayService.verifySignature(orderId, paymentId, signature)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("success", false, "error", "Payment signature verification failed"));
            }
        } else {
            if (orderId == null) orderId = profile.getPaymentOrderId();
            if (paymentId == null) paymentId = "pay_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        }

        profile.setPaymentOrderId(orderId);
        profile.setPaymentId(paymentId);
        profile.setPaidAt(LocalDateTime.now());
        profile.setQrUnlocked(true);
        profileService.saveProfile(profile);

        Map<String, Object> body = new HashMap<>();
        body.put("success", true);
        body.put("qrUnlocked", true);
        body.put("orderId", orderId);
        body.put("paymentId", paymentId);
        return ResponseEntity.ok(body);
    }
}
