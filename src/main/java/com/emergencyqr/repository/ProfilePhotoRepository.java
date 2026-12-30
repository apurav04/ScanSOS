package com.emergencyqr.repository;

import com.emergencyqr.model.ProfilePhoto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ProfilePhotoRepository extends JpaRepository<ProfilePhoto, UUID> {

    Optional<ProfilePhoto> findByProfileId(UUID profileId);

    void deleteByProfileId(UUID profileId);
}
