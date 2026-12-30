package com.emergencyqr.repository;

import com.emergencyqr.model.EmergencyEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface EmergencyEventRepository extends JpaRepository<EmergencyEvent, UUID> {

    List<EmergencyEvent> findTop10ByProfileIdOrderByCreatedAtDesc(UUID profileId);

    void deleteByProfileId(UUID profileId);
}
