package com.emergencyqr.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "emergency_events", indexes = @Index(name = "idx_events_profile", columnList = "profile_id"))
public class EmergencyEvent {
    @Id
    private UUID id;
    @Column(name = "profile_id", nullable = false)
    private UUID profileId;
    private String status; // "ACTIVE", "SENT", "FAILED"
    // Reporter details come from the browser, so their length is not limited
    @Column(columnDefinition = "text")
    private String reporterIp;
    @Column(columnDefinition = "text")
    private String reporterUserAgent;
    @Column(columnDefinition = "text")
    private String reporterDeviceSummary;
    private Double latitude;
    private Double longitude;
    private Double geoAccuracy;
    @Column(columnDefinition = "text")
    private String fallbackLocationText;
    private LocalDateTime createdAt;

    public EmergencyEvent() {
        this.id = UUID.randomUUID();
        this.status = "ACTIVE";
        this.createdAt = LocalDateTime.now();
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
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

    public String getReporterDeviceSummary() {
        return reporterDeviceSummary;
    }

    public void setReporterDeviceSummary(String reporterDeviceSummary) {
        this.reporterDeviceSummary = reporterDeviceSummary;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public Double getGeoAccuracy() {
        return geoAccuracy;
    }

    public void setGeoAccuracy(Double geoAccuracy) {
        this.geoAccuracy = geoAccuracy;
    }

    public String getFallbackLocationText() {
        return fallbackLocationText;
    }

    public void setFallbackLocationText(String fallbackLocationText) {
        this.fallbackLocationText = fallbackLocationText;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}




