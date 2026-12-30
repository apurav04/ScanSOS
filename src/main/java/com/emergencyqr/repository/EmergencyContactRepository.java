package com.emergencyqr.repository;

import com.emergencyqr.model.EmergencyContact;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface EmergencyContactRepository extends JpaRepository<EmergencyContact, UUID> {

    List<EmergencyContact> findByProfileIdOrderBySortOrder(UUID profileId);

    void deleteByProfileId(UUID profileId);
}
