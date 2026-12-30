package com.emergencyqr.service;

import com.emergencyqr.config.RedisStore;
import com.emergencyqr.model.EmergencyContact;
import com.emergencyqr.model.EmergencyEvent;
import com.emergencyqr.model.Profile;
import com.emergencyqr.repository.EmergencyEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class EmergencyService {

    private static final Logger log = LoggerFactory.getLogger(EmergencyService.class);
    
    @Autowired
    private ProfileService profileService;

    @Autowired
    private EmailService emailService;
    
    @Autowired
    private EmergencyEventRepository eventRepository;

    @Autowired
    private ObjectProvider<RedisStore> redisProvider;

    // Rate limiting is short-lived, so it stays in memory unless Redis is configured
    private final Map<String, List<Instant>> recentAlerts = new ConcurrentHashMap<>(); // profile + device -> alert times
    
    // Max 3 alerts per 15 minutes from one device for one profile, so scanning someone else's QR is never blocked
    private static final int MAX_REQUESTS = 3;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    // Saved times have no zone, so always use this one: a server abroad would otherwise shift them
    private static final ZoneId ALERT_ZONE = ZoneId.of("Asia/Kolkata");

    /** Its message is shown to the person sending the alert. */
    public static class TooManyAlertsException extends RuntimeException {
        TooManyAlertsException(long minutesLeft) {
            super("You've already sent " + MAX_REQUESTS + " alerts for this person. You can send another in about "
                    + minutesLeft + (minutesLeft == 1 ? " minute" : " minutes") + ". If they need help now, call 112.");
        }
    }

    public EmergencyEvent triggerEmergency(UUID profileId, EmergencyEvent event) {
        countAlert(profileId + "_" + generateDeviceFingerprint(event.getReporterIp(), event.getReporterUserAgent()));
        
        // Set profile ID
        event.setProfileId(profileId);
        event.setStatus("ACTIVE");
        event.setCreatedAt(LocalDateTime.now(ALERT_ZONE));
        
        // Save event
        eventRepository.save(event);
        
        // Emails the contacts; SMS is not connected
        sendNotifications(profileId, event);
        
        return event;
    }

    private void sendNotifications(UUID profileId, EmergencyEvent event) {
        Optional<Profile> profileOpt = profileService.getProfileById(profileId);
        if (profileOpt.isPresent()) {
            Profile profile = profileOpt.get();
            List<EmergencyContact> contacts = profileService.getEmergencyContacts(profileId);
            
            EmailTemplates.Email email = EmailTemplates.emergencyAlert(displayName(profile),
                    reportedAt(event), buildMapsLink(event), event.getGeoAccuracy());

            // Logs carry the alert ID only, never names, contact details or the location
            log.info("Alert {} started: location shared {}", event.getId(), hasLocation(event));
            int sent = 0;
            int failed = 0;
            int skipped = 0;
            for (EmergencyContact contact : contacts) {
                if (!"email".equals(contact.getType()) || !emailService.isConfigured()) {
                    skipped++; // SMS is not connected, and without Brevo neither is email
                } else if (emailService.send(contact.getValue(), email)) {
                    sent++;
                } else {
                    failed++;
                    log.error("Alert {}: an email to a contact failed", event.getId());
                }
            }
            log.info("Alert {} finished: {} emails sent, {} failed, {} contacts skipped", event.getId(), sent, failed, skipped);

            // Update event status
            event.setStatus("SENT");
            eventRepository.save(event);
        }
    }

    public static ZonedDateTime reportedAt(EmergencyEvent event) {
        return event.getCreatedAt().atZone(ALERT_ZONE);
    }

    public static boolean hasLocation(EmergencyEvent event) {
        return event.getLatitude() != null && event.getLongitude() != null;
    }

    public static String buildMapsLink(EmergencyEvent event) {
        if (!hasLocation(event)) {
            return null;
        }
        return String.format(Locale.ROOT, "https://www.google.com/maps/search/?api=1&query=%.6f,%.6f",
                event.getLatitude(), event.getLongitude());
    }

    private String displayName(Profile profile) {
        String name = ((profile.getFirstName() != null ? profile.getFirstName() : "") + " "
                + (profile.getLastName() != null ? profile.getLastName() : "")).trim();
        return name.isEmpty() ? "Your contact" : name;
    }

    /** Records an alert, or throws if this device has used up its alerts for this profile. */
    private void countAlert(String key) {
        RedisStore redis = redisProvider.getIfAvailable();
        if (redis != null) {
            countAlertRedis(redis, key);
            return;
        }
        Instant now = Instant.now();
        Instant windowStart = now.minus(WINDOW);
        // Forget devices whose alerts have all expired
        recentAlerts.values().removeIf(times -> !times.get(times.size() - 1).isAfter(windowStart));

        recentAlerts.compute(key, (k, times) -> {
            List<Instant> recent = new ArrayList<>(times == null ? List.of() : times);
            recent.removeIf(time -> !time.isAfter(windowStart));
            if (recent.size() >= MAX_REQUESTS) {
                long secondsLeft = Duration.between(now, recent.get(0).plus(WINDOW)).toSeconds();
                throw new TooManyAlertsException(secondsLeft / 60 + 1);
            }
            recent.add(now);
            return List.copyOf(recent);
        });
    }

    /** Same sliding-window rule as the in-memory map, but the timestamps live in Redis so they survive restarts. */
    private void countAlertRedis(RedisStore redis, String key) {
        Instant now = Instant.now();
        Instant windowStart = now.minus(WINDOW);
        List<Long> times = new ArrayList<>();
        String raw = redis.get("alerts:" + key);
        if (raw != null) {
            for (String part : raw.split(",")) {
                try {
                    long time = Long.parseLong(part.trim());
                    if (Instant.ofEpochMilli(time).isAfter(windowStart)) {
                        times.add(time);
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }
        times.sort(Long::compare);
        if (times.size() >= MAX_REQUESTS) {
            long secondsLeft = Duration.between(now, Instant.ofEpochMilli(times.get(0)).plus(WINDOW)).toSeconds();
            throw new TooManyAlertsException(secondsLeft / 60 + 1);
        }
        times.add(now.toEpochMilli());
        // The key lives a little longer than the window so the list is still there at the boundary
        redis.set("alerts:" + key, times.stream().map(String::valueOf).reduce((a, b) -> a + "," + b).orElse(""),
                WINDOW.plusMinutes(1));
    }

    private String generateDeviceFingerprint(String ip, String userAgent) {
        // Simple fingerprint: IP + User Agent hash
        return (ip != null ? ip : "unknown") + "_" + 
               (userAgent != null ? userAgent.hashCode() : 0);
    }

    public Optional<EmergencyEvent> getEmergencyEvent(UUID eventId) {
        return eventRepository.findById(eventId);
    }

    /** The latest 10 alerts, newest first. */
    public List<EmergencyEvent> getRecentAlerts(UUID profileId) {
        return eventRepository.findTop10ByProfileIdOrderByCreatedAtDesc(profileId);
    }
}




