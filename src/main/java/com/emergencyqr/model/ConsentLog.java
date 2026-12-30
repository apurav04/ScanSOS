package com.emergencyqr.model;

import java.time.LocalDateTime;
import java.util.UUID;

public class ConsentLog {
    private UUID id;
    private UUID profileId;
    private UUID emergencyEventId;
    private String consentTextVersion;
    private LocalDateTime consentedAt;
    private String reporterIp;
    private String reporterUserAgent;

    public ConsentLog() {
        this.id = UUID.randomUUID();
        this.consentedAt = LocalDateTime.now();
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getProfileId() {
        return profileId;
    }

    public void setProfileId(UUID profileId) {
        this.profileId = profileId;
    }

    public UUID getEmergencyEventId() {
        return emergencyEventId;
    }

    public void setEmergencyEventId(UUID emergencyEventId) {
        this.emergencyEventId = emergencyEventId;
    }

    public String getConsentTextVersion() {
        return consentTextVersion;
    }

    public void setConsentTextVersion(String consentTextVersion) {
        this.consentTextVersion = consentTextVersion;
    }

    public LocalDateTime getConsentedAt() {
        return consentedAt;
    }

    public void setConsentedAt(LocalDateTime consentedAt) {
        this.consentedAt = consentedAt;
    }

    public String getReporterIp() {
        return reporterIp;
    }

    public void setReporterIp(String reporterIp) {
        this.reporterIp = reporterIp;
    }

    public String getReporterUserAgent() {
        return reporterUserAgent;
    }

    public void setReporterUserAgent(String reporterUserAgent) {
        this.reporterUserAgent = reporterUserAgent;
    }
}




