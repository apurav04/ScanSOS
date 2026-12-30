package com.emergencyqr.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/** A signed-in browser. Only a hash of its token is stored, so a leaked table can't be used to sign in. */
@Entity
@Table(name = "login_sessions", indexes = @Index(name = "idx_sessions_profile", columnList = "profile_id"))
public class LoginSession {

    @Id
    @Column(name = "token_hash", length = 64)
    private String tokenHash;

    @Column(name = "profile_id", nullable = false)
    private UUID profileId;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected LoginSession() {
    }

    public LoginSession(String tokenHash, UUID profileId, Instant expiresAt) {
        this.tokenHash = tokenHash;
        this.profileId = profileId;
        this.expiresAt = expiresAt;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public UUID getProfileId() {
        return profileId;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }
}
