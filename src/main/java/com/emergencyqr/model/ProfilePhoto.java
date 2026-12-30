package com.emergencyqr.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

/** The profile picture itself, kept in the database so it moves with the app. */
@Entity
@Table(name = "profile_photos")
public class ProfilePhoto {

    @Id
    private UUID id;

    @Column(name = "profile_id", nullable = false, unique = true)
    private UUID profileId;

    @Column(name = "photo_data", nullable = false, columnDefinition = "bytea")
    private byte[] photoData;

    @Column(name = "content_type")
    private String contentType;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public ProfilePhoto() {
        this.id = UUID.randomUUID();
        this.updatedAt = LocalDateTime.now();
    }

    public ProfilePhoto(UUID profileId, byte[] photoData, String contentType) {
        this();
        this.profileId = profileId;
        this.photoData = photoData;
        this.contentType = contentType;
    }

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

    public byte[] getPhotoData() {
        return photoData;
    }

    public void setPhotoData(byte[] photoData) {
        this.photoData = photoData;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
