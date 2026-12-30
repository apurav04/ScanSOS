package com.emergencyqr.controller;

import com.emergencyqr.dto.OtpRequest;
import com.emergencyqr.service.EmailTemplates.OtpPurpose;
import com.emergencyqr.service.OtpService;
import com.emergencyqr.service.OtpService.Channel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/otp")
@CrossOrigin(origins = "*")
public class OtpController {

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE_DIGITS = Pattern.compile("^\\+?[0-9]{6,15}$");

    @Autowired
    private OtpService otpService;

    @PostMapping("/send")
    public ResponseEntity<?> send(@RequestBody OtpRequest request) {
        Channel channel = Channel.from(request.getChannel());
        String error = validateTarget(channel, request.getTarget());
        if (error != null) {
            return ResponseEntity.badRequest().body(Map.of("message", error));
        }

        // Only changes the email's wording. Password reset codes are sent by AuthController.
        otpService.send(channel, request.getTarget(),
                "account".equals(request.getPurpose()) ? OtpPurpose.ACCOUNT : OtpPurpose.CONTACT);

        Map<String, Object> body = new HashMap<>();
        body.put("message", channel == Channel.PHONE
                ? "Verification code sent by SMS"
                : "Verification code sent by email");
        body.put("expiresInSeconds", otpService.getCodeTtl().toSeconds());
        if (otpService.isDemoMode(channel)) {
            body.put("demoCode", otpService.getDemoCode());
        }
        return ResponseEntity.ok(body);
    }

    @PostMapping("/verify")
    public ResponseEntity<?> verify(@RequestBody OtpRequest request) {
        Channel channel = Channel.from(request.getChannel());
        String error = validateTarget(channel, request.getTarget());
        if (error != null) {
            return ResponseEntity.badRequest().body(Map.of("message", error));
        }

        OtpService.VerifyResult result = otpService.verify(channel, request.getTarget(), request.getCode());
        return switch (result.status()) {
            case VERIFIED -> ResponseEntity.ok(Map.of("verified", true));
            case INVALID_CODE -> ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Incorrect code. " + result.attemptsRemaining() + " attempt(s) remaining.",
                    "attemptsRemaining", result.attemptsRemaining()));
            case EXPIRED_OR_MISSING -> ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                    "verified", false,
                    "message", "Code expired or not requested. Send a new code."));
            case TOO_MANY_ATTEMPTS -> ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of(
                    "verified", false,
                    "message", "Too many incorrect attempts. Send a new code."));
        };
    }

    static String validateTarget(Channel channel, String target) {
        if (channel == null) {
            return "Channel must be 'phone' or 'email'";
        }
        if (target == null || target.trim().isEmpty()) {
            return channel == Channel.PHONE ? "Phone number is required" : "Email is required";
        }
        String normalized = OtpService.normalize(channel, target);
        if (channel == Channel.EMAIL && !EMAIL.matcher(normalized).matches()) {
            return "Invalid email format";
        }
        if (channel == Channel.PHONE && !PHONE_DIGITS.matcher(normalized).matches()) {
            return "Invalid phone number format";
        }
        return null;
    }
}
