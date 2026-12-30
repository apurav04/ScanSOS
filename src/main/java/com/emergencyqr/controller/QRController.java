package com.emergencyqr.controller;

import com.emergencyqr.service.ProfileService;
import com.emergencyqr.util.QRCodeGenerator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/qr")
@CrossOrigin(origins = "*")
public class QRController {

    private static final Logger log = LoggerFactory.getLogger(QRController.class);

    @Autowired
    private ProfileService profileService;

    /**
     * The QR points straight at the frontend SPA (https tunnel in the phone demo, localhost otherwise),
     * so a phone scanning it lands on a secure-context page where geolocation is allowed.
     * The backend's own /p/{slug} redirect only works when the backend itself is reachable.
     */
    @Value("${app.frontend.url:${app.base.url:http://localhost:8080}}")
    private String frontendUrl;

    @GetMapping("/{profileId}")
    public ResponseEntity<byte[]> getQRCode(@PathVariable UUID profileId) {
        try {
            var profileOpt = profileService.getProfileById(profileId);
            if (profileOpt.isEmpty()) {
                return ResponseEntity.notFound().build();
            }
            if (!profileOpt.get().isQrUnlocked()) {
                return ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED).build();
            }

            String slug = profileService.getSlugForProfile(profileId).orElse(profileId.toString());
            String root = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
            String qrText = root + "/#/p/" + slug;
            byte[] qrCodeBytes = QRCodeGenerator.generateQRCode(qrText, 560, 560);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.IMAGE_PNG);
            headers.setContentLength(qrCodeBytes.length);
            headers.set("Content-Disposition", "inline; filename=qr-" + profileId + ".png");

            return new ResponseEntity<>(qrCodeBytes, headers, HttpStatus.OK);

        } catch (Exception e) {
            log.error("QR image failed: {}", e.getClass().getSimpleName(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}




