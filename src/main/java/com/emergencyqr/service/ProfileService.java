package com.emergencyqr.service;

import com.emergencyqr.model.EmergencyContact;
import com.emergencyqr.model.Profile;
import com.emergencyqr.model.ProfilePhoto;
import com.emergencyqr.repository.EmergencyContactRepository;
import com.emergencyqr.repository.EmergencyEventRepository;
import com.emergencyqr.repository.LoginSessionRepository;
import com.emergencyqr.repository.ProfilePhotoRepository;
import com.emergencyqr.repository.ProfileRepository;
import com.emergencyqr.util.PublicCodeGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class ProfileService {

    @Autowired
    private ProfileRepository profileRepository;

    @Autowired
    private EmergencyContactRepository contactRepository;

    @Autowired
    private ProfilePhotoRepository photoRepository;

    @Autowired
    private EmergencyEventRepository eventRepository;

    @Autowired
    private LoginSessionRepository sessionRepository;

    /** Saves a new profile with its contacts and gives it a random public code for the QR. */
    @Transactional
    public Profile createProfile(Profile profile) {
        profile.setCreatedAt(LocalDateTime.now());
        profile.setUpdatedAt(LocalDateTime.now());
        profile.setEmail(normalizeEmail(profile.getEmail()));
        profile.setSlug(newPublicCode());
        if (profile.getPhotoData() != null) {
            profile.setPhotoUrl(newPhotoUrl(profile.getSlug()));
        }

        List<EmergencyContact> contacts = profile.getEmergencyContacts() != null
                ? profile.getEmergencyContacts() : new ArrayList<>();
        for (int i = 0; i < contacts.size(); i++) {
            contacts.get(i).setProfileId(profile.getId());
            contacts.get(i).setSortOrder(i);
        }

        Profile saved = profileRepository.saveAndFlush(profile);
        contactRepository.saveAll(contacts);
        if (profile.getPhotoData() != null) {
            persistPhoto(profile.getId(), profile.getPhotoData(), profile.getPhotoContentType());
        }
        return saved;
    }

    private String newPublicCode() {
        String code;
        do {
            code = PublicCodeGenerator.generate();
        } while (profileRepository.existsBySlug(code));
        return code;
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    /** Saves changes made to an existing profile. */
    public Profile saveProfile(Profile profile) {
        profile.setUpdatedAt(LocalDateTime.now());
        return profileRepository.save(profile);
    }

    public Optional<Profile> getProfileByEmail(String email) {
        return profileRepository.findByEmail(normalizeEmail(email));
    }

    public void updatePassword(UUID profileId, String newPassword) {
        profileRepository.findById(profileId).ifPresent(profile -> {
            profile.setPassword(newPassword);
            saveProfile(profile);
        });
    }

    /** Emergency contacts are not loaded here; use {@link #getEmergencyContacts(UUID)}. */
    public Optional<Profile> getProfileById(UUID profileId) {
        return profileRepository.findById(profileId);
    }

    public Optional<Profile> getPublicProfile(UUID profileId) {
        return getProfileById(profileId).map(profile -> {
            // Copy only the fields that are safe to show publicly
            Profile publicProfile = new Profile();
            publicProfile.setId(profile.getId());
            publicProfile.setSlug(profile.getSlug());
            publicProfile.setFirstName(profile.getFirstName());
            publicProfile.setLastName(profile.getLastName());
            publicProfile.setPhotoUrl(profile.getPhotoUrl());
            publicProfile.setCityArea(profile.getCityArea());
            publicProfile.setBloodGroup(profile.getBloodGroup());
            publicProfile.setMedicalNotes(profile.getMedicalNotes());
            publicProfile.setCreatedAt(profile.getCreatedAt());
            publicProfile.setQrUnlocked(profile.isQrUnlocked());
            return publicProfile;
        });
    }

    public List<EmergencyContact> getEmergencyContacts(UUID profileId) {
        return contactRepository.findByProfileIdOrderBySortOrder(profileId);
    }

    /** Replaces all of a profile's contacts. */
    @Transactional
    public void replaceContacts(UUID profileId, List<EmergencyContact> contacts) {
        contactRepository.deleteByProfileId(profileId);
        for (int i = 0; i < contacts.size(); i++) {
            contacts.get(i).setProfileId(profileId);
            contacts.get(i).setSortOrder(i);
        }
        contactRepository.saveAll(contacts);
    }

    /** Gives a profile a new public code. QR stickers and links using the old one stop working. */
    @Transactional
    public Optional<Profile> regeneratePublicCode(UUID profileId) {
        return profileRepository.findById(profileId).map(profile -> {
            profile.setSlug(newPublicCode());
            return saveProfile(profile);
        });
    }

    /** Permanently removes a profile and everything stored about it. */
    @Transactional
    public void deleteProfile(UUID profileId) {
        contactRepository.deleteByProfileId(profileId);
        photoRepository.deleteByProfileId(profileId);
        eventRepository.deleteByProfileId(profileId);
        sessionRepository.deleteByProfileId(profileId);
        profileRepository.deleteById(profileId);
    }

    /** The stored photo bytes for a profile, if it has one. */
    public Optional<ProfilePhoto> getPhoto(UUID profileId) {
        return photoRepository.findByProfileId(profileId);
    }

    /** Replaces a profile's photo and the link that points to it. */
    @Transactional
    public Optional<Profile> updatePhoto(UUID profileId, byte[] photoData, String contentType) {
        return profileRepository.findById(profileId).map(profile -> {
            persistPhoto(profileId, photoData, contentType);
            profile.setPhotoUrl(newPhotoUrl(profile.getSlug()));
            return saveProfile(profile);
        });
    }

    /** Photo link with no server name, so it also works on a phone. Uses the public code, never the profile ID. */
    public static String photoPath(String publicCode) {
        return "/api/profiles/public/slug/" + publicCode + "/photo";
    }

    private static String newPhotoUrl(String publicCode) {
        return photoPath(publicCode) + "?v=" + System.currentTimeMillis(); // the version makes browsers reload it
    }

    private ProfilePhoto persistPhoto(UUID profileId, byte[] photoData, String contentType) {
        ProfilePhoto photo = photoRepository.findByProfileId(profileId)
                .orElseGet(() -> new ProfilePhoto(profileId, null, null));
        photo.setPhotoData(photoData);
        photo.setContentType(contentType);
        photo.setUpdatedAt(LocalDateTime.now());
        return photoRepository.save(photo);
    }

    public boolean profileExists(UUID profileId) {
        return profileRepository.existsById(profileId);
    }

    public Optional<Profile> updateProfile(UUID profileId, String firstName, String lastName,
                                         String cityArea, String bloodGroup, String medicalNotes) {
        return profileRepository.findById(profileId).map(profile -> {
            if (firstName != null) profile.setFirstName(firstName.trim());
            if (lastName != null) profile.setLastName(lastName.trim());
            if (cityArea != null) profile.setCityArea(cityArea.trim());
            if (bloodGroup != null) profile.setBloodGroup(bloodGroup);
            if (medicalNotes != null) profile.setMedicalNotes(medicalNotes);
            return saveProfile(profile);
        });
    }

    /** Finds a profile by the public code in its QR. */
    public Optional<Profile> getProfileBySlug(String slug) {
        return profileRepository.findBySlug(slug);
    }

    /** The public code used in a profile's QR and public link. */
    public Optional<String> getSlugForProfile(UUID profileId) {
        return profileRepository.findById(profileId).map(Profile::getSlug);
    }
}
