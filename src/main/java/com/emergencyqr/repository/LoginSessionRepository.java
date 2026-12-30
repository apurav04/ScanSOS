package com.emergencyqr.repository;

import com.emergencyqr.model.LoginSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.UUID;

public interface LoginSessionRepository extends JpaRepository<LoginSession, String> {

    void deleteByProfileId(UUID profileId);

    void deleteByExpiresAtBefore(Instant time);
}
