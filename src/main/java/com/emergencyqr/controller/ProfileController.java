package com.emergencyqr.controller;

import com.emergencyqr.dto.ProfileResponse;
import com.emergencyqr.dto.PublicProfileResponse;
import com.emergencyqr.dto.UpdateContactsRequest;
import com.emergencyqr.dto.UpdateProfileRequest;
import com.emergencyqr.model.EmergencyContact;
import com.emergencyqr.model.Profile;
import com.emergencyqr.service.EmergencyService;
import com.emergencyqr.service.LoginAttemptService;
import com.emergencyqr.service.OtpService;
import com.emergencyqr.service.OtpService.Channel;
import com.emergencyqr.service.ProfileService;
import com.emergencyqr.service.SessionService;
import com.emergencyqr.util.PasswordUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/profiles")
@CrossOrigin(origins = "*")
public class ProfileController {

    @Autowired
    private ProfileService profileService;

    @Autowired
    private OtpService otpService;

    @Autowired
    private SessionService sessionService;

    @Autowired
    private EmergencyService emergencyService;

    @Autowired
    private LoginAttemptService attempts;

    /**
     * Public links point at the frontend SPA (https tunnel in the phone demo, localhost otherwise),
     * so a phone opening the link gets a secure-context page where geolocation is allowed.
     * The backend's own /p/{slug} redirect only works when the backend itself is reachable.
     */
    @Value("${app.frontend.url:${app.base.url:http://localhost:8080}}")
    private String frontendUrl;

    private String publicUrl(String slug) {
        String root = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        return root + "/#/p/" + slug;
    }

    private static final Logger log = LoggerFactory.getLogger(ProfileController.class);

    private static final String UPLOAD_DIR = "uploads/photos/";

    /** Only plain image formats: SVG or HTML uploads could run scripts in a visitor's browser. */
    private static final Set<String> PHOTO_TYPES = Set.of("image/jpeg", "image/png", "image/gif", "image/webp");

    @PostMapping
    public ResponseEntity<?> createProfile(
            @RequestParam("firstName") String firstName,
            @RequestParam("lastName") String lastName,
            @RequestParam("email") String email,
            @RequestParam("password") String password,
            @RequestParam("photo") MultipartFile photo,
            @RequestParam("cityArea") String cityArea,
            @RequestParam(value = "bloodGroup", required = false) String bloodGroup,
            @RequestParam(value = "medicalNotes", required = false) String medicalNotes,
            @RequestParam("securityQuestion") String securityQuestion,
            @RequestParam("securityAnswer") String securityAnswer,
            @RequestParam("dateOfBirth") String dateOfBirth,
            @RequestParam("emergencyPhones") List<String> emergencyPhones,
            @RequestParam("emergencyEmails") List<String> emergencyEmails) {

        try {
            // Validate inputs
            if (firstName == null || firstName.trim().isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            if (lastName == null || lastName.trim().isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            if (photo == null || photo.isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            if (!PHOTO_TYPES.contains(contentTypeOf(photo))) {
                return ResponseEntity.badRequest().body(Map.of("message", "Photo must be a JPG, PNG, GIF or WebP image"));
            }
            if (emergencyPhones == null || emergencyPhones.isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            if (emergencyEmails == null || emergencyEmails.isEmpty()) {
                return ResponseEntity.badRequest().build();
            }

            // Verify account email OTP
            if (email == null || email.trim().isEmpty() || !otpService.isVerified(Channel.EMAIL, email)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Account email has not been verified"));
            }

            for (String phone : emergencyPhones) {
                if (phone != null && !phone.trim().isEmpty() && !otpService.isVerified(Channel.PHONE, phone)) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("message", "Emergency contact phone " + phone.trim() + " has not been verified"));
                }
            }
            for (String contactEmail : emergencyEmails) {
                if (contactEmail != null && !contactEmail.trim().isEmpty() && !otpService.isVerified(Channel.EMAIL, contactEmail)) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("message", "Emergency contact email " + contactEmail.trim() + " has not been verified"));
                }
            }

            // Reject duplicate email
            String emailLower = email != null ? email.trim().toLowerCase() : "";
            if (profileService.getProfileByEmail(emailLower).isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "Email already registered"));
            }

            // Create profile
            Profile profile = new Profile();
            profile.setFirstName(firstName.trim());
            profile.setLastName(lastName.trim());
            profile.setEmail(email.trim().toLowerCase());
            profile.setPassword(PasswordUtil.hashPassword(password));
            profile.setCityArea(cityArea != null ? cityArea.trim() : "");
            profile.setBloodGroup(bloodGroup);
            profile.setMedicalNotes(medicalNotes);
            profile.setSecurityQuestion(securityQuestion);
            profile.setSecurityAnswer(PasswordUtil.hashPassword(securityAnswer.toLowerCase().trim()));
            if (dateOfBirth == null || dateOfBirth.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Date of birth is required."));
            }
            try {
                profile.setDateOfBirth(LocalDate.parse(dateOfBirth.trim()));
            } catch (Exception e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid date of birth. Use YYYY-MM-DD."));
            }

            // createProfile stores the photo in the database and sets its link
            profile.setPhotoData(photo.getBytes());
            profile.setPhotoContentType(contentTypeOf(photo));

            // Create emergency contacts
            List<EmergencyContact> contacts = new ArrayList<>();
            for (String phone : emergencyPhones) {
                if (phone != null && !phone.trim().isEmpty()) {
                    EmergencyContact contact = new EmergencyContact("phone", phone.trim(), profile.getId());
                    contacts.add(contact);
                }
            }
            for (String contactEmail : emergencyEmails) {
                if (contactEmail != null && !contactEmail.trim().isEmpty()) {
                    EmergencyContact contact = new EmergencyContact("email", contactEmail.trim(), profile.getId());
                    contacts.add(contact);
                }
            }
            profile.setEmergencyContacts(contacts);

            // Save profile
            Profile savedProfile = profileService.createProfile(profile);
            otpService.consume(Channel.EMAIL, email);
            contacts.forEach(c -> otpService.consume(
                    "phone".equals(c.getType()) ? Channel.PHONE : Channel.EMAIL, c.getValue()));

            // Create response
            ProfileResponse response = new ProfileResponse();
            response.setProfileId(savedProfile.getId());
            response.setFirstName(savedProfile.getFirstName());
            response.setLastName(savedProfile.getLastName());
            response.setPhotoUrl(savedProfile.getPhotoUrl());
            response.setCityArea(savedProfile.getCityArea());
            response.setBloodGroup(savedProfile.getBloodGroup());
            response.setMedicalNotes(savedProfile.getMedicalNotes());
            response.setCreatedAt(savedProfile.getCreatedAt());
            String slug = profileService.getSlugForProfile(savedProfile.getId()).orElse(savedProfile.getId().toString());
            response.setPublicUrl(publicUrl(slug));

            // The new owner is signed in straight away, so they can go on to payment
            return ResponseEntity.status(HttpStatus.CREATED)
                    .header(HttpHeaders.SET_COOKIE, sessionService.signIn(savedProfile.getId()).toString())
                    .body(response);

        } catch (DataIntegrityViolationException e) {
            // Two sign-ups with the same email at the same moment: the database keeps only the first
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Email already registered"));
        } catch (Exception e) {
            log.error("Profile creation failed: {}", e.getClass().getSimpleName(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PutMapping("/{profileId}")
    public ResponseEntity<?> updateProfile(@PathVariable UUID profileId,
                                          @RequestBody UpdateProfileRequest request) {
        if (request.getFirstName() == null || request.getFirstName().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "First name is required"));
        }
        if (request.getLastName() == null || request.getLastName().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Last name is required"));
        }
        return profileService.updateProfile(profileId,
                        request.getFirstName(),
                        request.getLastName(),
                        request.getCityArea(),
                        request.getBloodGroup(),
                        request.getMedicalNotes())
                .map(updated -> toProfileResponse(updated, true))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{profileId}/photo")
    public ResponseEntity<?> updateProfilePhoto(
            @PathVariable UUID profileId,
            @RequestParam("photo") MultipartFile photo) {
        if (photo == null || photo.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Photo is required"));
        }
        String contentType = contentTypeOf(photo);
        if (!PHOTO_TYPES.contains(contentType)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Photo must be a JPG, PNG, GIF or WebP image"));
        }
        try {
            return profileService.updatePhoto(profileId, photo.getBytes(), contentType)
                    .map(updated -> toProfileResponse(updated, true))
                    .orElse(ResponseEntity.notFound().build());
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Failed to save photo"));
        }
    }

    /** The owner's own view of the profile. */
    @GetMapping("/{profileId}/public")
    public ResponseEntity<PublicProfileResponse> getPublicProfile(@PathVariable UUID profileId) {
        return profileService.getPublicProfile(profileId)
                .map(profile -> toProfileResponse(profile, true))
                .orElse(ResponseEntity.notFound().build());
    }
    @GetMapping("/{profileId}/contacts")
    public ResponseEntity<?> getEmergencyContacts(@PathVariable UUID profileId) {
        if (!profileService.profileExists(profileId)) {
            return ResponseEntity.notFound().build();
        }
        List<EmergencyContact> contacts = profileService.getEmergencyContacts(profileId);
        List<String> phones = contacts.stream().filter(c -> "phone".equals(c.getType())).map(EmergencyContact::getValue).toList();
        List<String> emails = contacts.stream().filter(c -> "email".equals(c.getType())).map(EmergencyContact::getValue).toList();

        // Contacts are stored per channel in registration order, so the i-th phone and i-th email belong together.
        List<Map<String, Object>> paired = new ArrayList<>();
        for (int i = 0; i < Math.max(phones.size(), emails.size()); i++) {
            paired.add(Map.of(
                    "phone", i < phones.size() ? phones.get(i) : "",
                    "email", i < emails.size() ? emails.get(i) : "",
                    "verified", true));
        }
        return ResponseEntity.ok(paired);
    }

    @GetMapping("/{profileId}/slug")
    public ResponseEntity<?> getProfileSlug(@PathVariable UUID profileId) {
        return profileService.getSlugForProfile(profileId)
                .map(slug -> ResponseEntity.ok(Map.of("slug", slug, "publicUrl", publicUrl(slug))))
                .orElse(ResponseEntity.notFound().build());
    }

    /** Replaces the emergency contacts. Only numbers and emails that aren't already on the profile need a code. */
    @PutMapping("/{profileId}/contacts")
    public ResponseEntity<?> updateContacts(@PathVariable UUID profileId, @RequestBody UpdateContactsRequest request) {
        List<UpdateContactsRequest.Contact> submitted = request.contacts();
        if (submitted == null || submitted.size() < 2 || submitted.size() > 3) {
            return badRequest("Add 2 or 3 emergency contacts");
        }

        Set<String> alreadyVerified = new HashSet<>();
        for (EmergencyContact saved : profileService.getEmergencyContacts(profileId)) {
            alreadyVerified.add(contactKey(Channel.from(saved.getType()), saved.getValue()));
        }

        Set<String> seen = new HashSet<>();
        List<EmergencyContact> contacts = new ArrayList<>();
        for (Channel channel : List.of(Channel.PHONE, Channel.EMAIL)) {
            for (UpdateContactsRequest.Contact contact : submitted) {
                String value = contact == null ? null : channel == Channel.PHONE ? contact.phone() : contact.email();
                String error = OtpController.validateTarget(channel, value);
                if (error != null) {
                    return badRequest(error);
                }
                value = value.trim();
                String key = contactKey(channel, value);
                if (!seen.add(key)) {
                    return badRequest(value + " is used for more than one contact");
                }
                if (!alreadyVerified.contains(key) && !otpService.isVerified(channel, value)) {
                    return badRequest(value + " has not been verified");
                }
                contacts.add(new EmergencyContact(channel == Channel.PHONE ? "phone" : "email", value, profileId));
            }
        }

        profileService.replaceContacts(profileId, contacts);
        contacts.forEach(c -> otpService.consume(Channel.from(c.getType()), c.getValue()));
        return getEmergencyContacts(profileId);
    }

    private static String contactKey(Channel channel, String value) {
        return channel + ":" + OtpService.normalize(channel, value);
    }

    private static ResponseEntity<?> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    /** Recent alerts for the owner. Leaves out the reporter's IP address and device. */
    @GetMapping("/{profileId}/alerts")
    public List<Map<String, Object>> getRecentAlerts(@PathVariable UUID profileId) {
        return emergencyService.getRecentAlerts(profileId).stream().map(event -> {
            Map<String, Object> alert = new HashMap<>();
            alert.put("id", event.getId());
            alert.put("reportedAt", EmergencyService.reportedAt(event).toInstant().toString());
            alert.put("mapsLink", EmergencyService.buildMapsLink(event));
            alert.put("accuracyMetres", event.getGeoAccuracy());
            return alert;
        }).toList();
    }

    /** For a lost sticker or sold vehicle: the old QR stops working and the owner prints the new one. */
    @PostMapping("/{profileId}/new-qr")
    public ResponseEntity<?> regenerateQr(@PathVariable UUID profileId) {
        return profileService.regeneratePublicCode(profileId)
                .map(updated -> toProfileResponse(updated, true))
                .orElse(ResponseEntity.notFound().build());
    }

    /** Permanently deletes the account. Asks for the password again, in case someone else is using the owner's browser. */
    @PostMapping("/{profileId}/delete")
    public ResponseEntity<?> deleteAccount(@PathVariable UUID profileId, @RequestBody Map<String, String> request,
                                           HttpServletRequest httpRequest) {
        Optional<Profile> profileOpt = profileService.getProfileById(profileId);
        if (profileOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Profile profile = profileOpt.get();
        if (attempts.isBlocked(profile.getEmail())) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", "Too many wrong attempts. Please try again in 15 minutes."));
        }
        String password = request.get("password");
        if (password == null || !PasswordUtil.verifyPassword(password, profile.getPassword())) {
            attempts.recordFailure(profile.getEmail());
            return badRequest("That password is incorrect");
        }
        try {
            deleteLegacyPhotos(profileId); // first, so a locked file can't leave a photo behind after the account is gone
            profileService.deleteProfile(profileId);
        } catch (IOException | RuntimeException e) {
            log.error("Could not delete profile {}", profileId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Your account could not be deleted. Please try again."));
        }
        attempts.reset(profile.getEmail());
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, sessionService.signOut(httpRequest).toString())
                .build();
    }

    private static void deleteLegacyPhotos(UUID profileId) throws IOException {
        Path dir = Paths.get(UPLOAD_DIR);
        if (!Files.isDirectory(dir)) {
            return;
        }
        List<Path> photos;
        try (Stream<Path> files = Files.list(dir)) {
            photos = files.filter(p -> p.getFileName().toString().startsWith(profileId + ".")).toList();
        }
        for (Path photo : photos) {
            Files.deleteIfExists(photo);
        }
    }

    /** What anyone scanning the QR sees. */
    @GetMapping("/public/slug/{slug}")
    public ResponseEntity<PublicProfileResponse> getPublicProfileBySlug(@PathVariable String slug) {
        return profileService.getProfileBySlug(slug)
                .flatMap(profile -> profileService.getPublicProfile(profile.getId()))
                .map(profile -> toProfileResponse(profile, false))
                .orElse(ResponseEntity.notFound().build());
    }

    /** Serves the photo. One that is still only on disk is copied into the database the first time it is viewed. */
    @GetMapping("/public/slug/{slug}/photo")
    public ResponseEntity<byte[]> getPhotoBySlug(@PathVariable String slug) {
        Optional<Profile> profileOpt = profileService.getProfileBySlug(slug);
        if (profileOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        UUID profileId = profileOpt.get().getId();
        var photoOpt = profileService.getPhoto(profileId);
        if (photoOpt.isPresent()) {
            return photoResponse(photoOpt.get().getPhotoData(), photoOpt.get().getContentType());
        }
        var legacyOpt = readLegacyPhoto(profileId);
        if (legacyOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        LegacyPhoto legacy = legacyOpt.get();
        profileService.updatePhoto(profileId, legacy.data(), legacy.contentType());
        return photoResponse(legacy.data(), legacy.contentType());
    }

    /** The private profile ID is only included for the owner. */
    private ResponseEntity<PublicProfileResponse> toProfileResponse(Profile profile, boolean owner) {
        PublicProfileResponse response = new PublicProfileResponse();
        if (owner) {
            response.setProfileId(profile.getId());
        }
        response.setFirstName(profile.getFirstName());
        response.setLastName(profile.getLastName());
        response.setPhotoUrl(resolvePhotoUrl(profile));
        response.setCityArea(profile.getCityArea());
        response.setBloodGroup(profile.getBloodGroup());
        response.setMedicalNotes(profile.getMedicalNotes());
        response.setPublicUrl(publicUrl(profile.getSlug()));
        response.setQrUnlocked(profile.isQrUnlocked());
        return ResponseEntity.ok(response);
    }

    /** Older profiles have links containing localhost or the profile ID, so the link is always rebuilt. */
    private static String resolvePhotoUrl(Profile profile) {
        String saved = profile.getPhotoUrl();
        if (saved == null) {
            return null;
        }
        String version = saved.contains("?") ? saved.substring(saved.indexOf('?')) : "";
        return ProfileService.photoPath(profile.getSlug()) + version;
    }
    private ResponseEntity<byte[]> photoResponse(byte[] data, String contentType) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(
                contentType != null && PHOTO_TYPES.contains(contentType) ? contentType : MediaType.IMAGE_JPEG_VALUE));
        headers.setCacheControl("public, max-age=86400");
        return new ResponseEntity<>(data, headers, HttpStatus.OK);
    }

    private record LegacyPhoto(byte[] data, String contentType) {
    }

    private Optional<LegacyPhoto> readLegacyPhoto(UUID profileId) {
        Path dir = Paths.get(UPLOAD_DIR);
        if (!Files.isDirectory(dir)) {
            return Optional.empty();
        }
        try (Stream<Path> files = Files.list(dir)) {
            return files.filter(Files::isRegularFile)
                    .filter(p -> p.getFileName().toString().startsWith(profileId + "."))
                    .findFirst()
                    .map(p -> {
                        try {
                            return new LegacyPhoto(Files.readAllBytes(p),
                                    contentTypeForName(p.getFileName().toString()));
                        } catch (IOException e) {
                            return null;
                        }
                    })
                    .filter(photo -> photo != null);
        } catch (IOException e) {
            return Optional.empty();
        }
    }

    private String contentTypeOf(MultipartFile photo) {
        String contentType = photo.getContentType();
        if (contentType != null && !contentType.isBlank()) {
            return contentType.toLowerCase();
        }
        return contentTypeForName(photo.getOriginalFilename());
    }

    private String contentTypeForName(String filename) {
        if (filename != null) {
            String name = filename.toLowerCase();
            if (name.endsWith(".png")) return MediaType.IMAGE_PNG_VALUE;
            if (name.endsWith(".gif")) return MediaType.IMAGE_GIF_VALUE;
            if (name.endsWith(".webp")) return "image/webp";
            if (name.endsWith(".bmp")) return "image/bmp";
        }
        return MediaType.IMAGE_JPEG_VALUE;
    }
}

