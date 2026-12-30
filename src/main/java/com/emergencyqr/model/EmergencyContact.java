package com.emergencyqr.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "emergency_contacts", indexes = @Index(name = "idx_contacts_profile", columnList = "profile_id"))
public class EmergencyContact {
    @Id
    private UUID id;
    @Column(name = "contact_type", nullable = false)
    private String type; // "phone" or "email"
    @Column(name = "contact_value", nullable = false) // VALUE is a reserved word in some databases
    private String value;
    @Column(name = "profile_id", nullable = false)
    private UUID profileId;
    /** Registration order; phones and emails are paired up by it. */
    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public EmergencyContact() {
        this.id = UUID.randomUUID();
    }

    public EmergencyContact(String type, String value, UUID profileId) {
        this();
        this.type = type;
        this.value = value;
        this.profileId = profileId;
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }

    public UUID getProfileId() {
        return profileId;
    }

    public void setProfileId(UUID profileId) {
        this.profileId = profileId;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}




