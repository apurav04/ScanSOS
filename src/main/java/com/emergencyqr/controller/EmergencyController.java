package com.emergencyqr.controller;

import com.emergencyqr.dto.EmergencyTriggerRequest;
import com.emergencyqr.model.EmergencyEvent;
import com.emergencyqr.service.EmergencyService;
import com.emergencyqr.service.ProfileService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/emergency")
@CrossOrigin(origins = "*")
public class EmergencyController {

    private static final Logger log = LoggerFactory.getLogger(EmergencyController.class);

    @Autowired
    private EmergencyService emergencyService;

    @Autowired
    private ProfileService profileService;

    /** Open to anyone who scanned the QR, so it takes the public code rather than the profile ID. */
    @PostMapping("/{code}/trigger")
    public ResponseEntity<Map<String, Object>> triggerEmergency(
            @PathVariable String code,
            @RequestBody EmergencyTriggerRequest request,
            HttpServletRequest httpRequest) {

        try {
            // Check if profile exists
            var profileOpt = profileService.getProfileBySlug(code);
            if (profileOpt.isEmpty()) {
                return ResponseEntity.notFound().build();
            }
            UUID profileId = profileOpt.get().getId();

            // Check consent
            if (request.getConsentGiven() == null || !request.getConsentGiven()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Consent is required to trigger emergency"));
            }

            // Create emergency event
            EmergencyEvent event = new EmergencyEvent();
            if (isValidCoordinate(request.getLatitude(), request.getLongitude())) {
                event.setLatitude(request.getLatitude());
                event.setLongitude(request.getLongitude());
                event.setGeoAccuracy(request.getGeoAccuracy());
            }
            event.setReporterDeviceSummary(request.getDeviceInfo());
            event.setReporterIp(getClientIp(httpRequest));
            event.setReporterUserAgent(httpRequest.getHeader("User-Agent"));

            // Trigger emergency
            EmergencyEvent savedEvent = emergencyService.triggerEmergency(profileId, event);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Emergency alert sent successfully");
            response.put("eventId", savedEvent.getId());
            response.put("status", savedEvent.getStatus());
            response.put("locationShared", EmergencyService.hasLocation(savedEvent));
            String mapsLink = EmergencyService.buildMapsLink(savedEvent);
            if (mapsLink != null) {
                response.put("mapsLink", mapsLink);
            }

            return ResponseEntity.ok(response);

        } catch (EmergencyService.TooManyAlertsException e) {
            log.warn("Alert blocked: too many from one device");
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(errorResponse);
        } catch (Exception e) {
            log.error("Alert request failed: {}", e.getClass().getSimpleName(), e);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", "The alert could not be sent. Please try again. If they need help now, call 112.");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    private boolean isValidCoordinate(Double lat, Double lng) {
        return lat != null && lng != null
                && !lat.isNaN() && !lng.isNaN()
                && lat >= -90 && lat <= 90
                && lng >= -180 && lng <= 180;
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}




