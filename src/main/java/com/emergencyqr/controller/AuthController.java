package com.emergencyqr.controller;

import com.emergencyqr.dto.*;
import com.emergencyqr.model.Profile;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    @Autowired
    private ProfileService profileService;

    @Autowired
    private SessionService sessionService;

    @Autowired
    private LoginAttemptService attempts;

    @Autowired
    private OtpService otpService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            if (attempts.isBlocked(request.getEmail())) {
                return tooManyAttempts();
            }
            Optional<Profile> profileOpt = profileService.getProfileByEmail(request.getEmail());
            
            if (profileOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email or password"));
            }

            Profile profile = profileOpt.get();
            
            if (!PasswordUtil.verifyPassword(request.getPassword(), profile.getPassword())) {
                attempts.recordFailure(request.getEmail());
                log.warn("Sign-in rejected: wrong password");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email or password"));
            }

            attempts.reset(request.getEmail());
            // Old accounts still hold a fast SHA-256 hash; replace it with BCrypt on first sign-in
            if (PasswordUtil.needsRehash(profile.getPassword())) {
                profileService.updatePassword(profile.getId(), PasswordUtil.hashPassword(request.getPassword()));
            }
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Login successful");
            response.put("profileId", profile.getId());
            response.put("firstName", profile.getFirstName());
            response.put("lastName", profile.getLastName());

            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, sessionService.signIn(profile.getId()).toString())
                    .body(response);
        } catch (Exception e) {
            log.error("Sign-in failed unexpectedly: {}", e.getClass().getSimpleName(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "An error occurred during login"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, sessionService.signOut(request).toString())
                .build();
    }

    private static ResponseEntity<?> tooManyAttempts() {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(Map.of("message", "Too many wrong attempts. Please try again in 15 minutes."));
    }

    /** Checks the security answer and counts wrong ones, so it can't be guessed endlessly. */
    private boolean isCorrectAnswer(Profile profile, String answer) {
        boolean correct = answer != null
                && PasswordUtil.verifyPassword(answer.toLowerCase().trim(), profile.getSecurityAnswer());
        if (correct && PasswordUtil.needsRehash(profile.getSecurityAnswer())) {
            profile.setSecurityAnswer(PasswordUtil.hashPassword(answer.toLowerCase().trim()));
            profileService.saveProfile(profile);
        }
        if (!correct) {
            attempts.recordFailure(profile.getEmail());
        }
        return correct;
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        try {
            Optional<Profile> profileOpt = profileService.getProfileByEmail(request.getEmail());
            
            if (profileOpt.isEmpty()) {
                // Don't reveal if email exists for security
                return ResponseEntity.ok(Map.of("message", "If the email exists, a verification code has been sent"));
            }

            Profile profile = profileOpt.get();
            otpService.send(Channel.EMAIL, profile.getEmail(),
                    com.emergencyqr.service.EmailTemplates.OtpPurpose.PASSWORD_RESET);

            Map<String, Object> response = new HashMap<>();
            response.put("otpSent", true);
            response.put("securityQuestion", profile.getSecurityQuestion());
            response.put("message", "Verification code sent to your email");
            if (otpService.isDemoMode(Channel.EMAIL)) {
                response.put("demoCode", otpService.getDemoCode());
            }
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Password reset code failed: {}", e.getClass().getSimpleName(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Could not send verification code. Please try again."));
        }
    }

    @PostMapping("/verify-security-answer")
    public ResponseEntity<?> verifySecurityAnswer(@RequestBody VerifySecurityAnswerRequest request) {
        try {
            if (attempts.isBlocked(request.getEmail())) {
                return tooManyAttempts();
            }
            Optional<Profile> profileOpt = profileService.getProfileByEmail(request.getEmail());
            
            if (profileOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email"));
            }

            Profile profile = profileOpt.get();
            
            // Verify security answer (case-insensitive)
            if (!isCorrectAnswer(profile, request.getSecurityAnswer())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Incorrect security answer"));
            }

            // Return success (allows password reset)
            return ResponseEntity.ok(Map.of("message", "Security answer verified"));
        } catch (Exception e) {
            log.error("Security answer check failed: {}", e.getClass().getSimpleName(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "An error occurred"));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody ResetPasswordRequest request) {
        try {
            if (attempts.isBlocked(request.getEmail())) {
                return tooManyAttempts();
            }
            Optional<Profile> profileOpt = profileService.getProfileByEmail(request.getEmail());
            
            if (profileOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email"));
            }

            Profile profile = profileOpt.get();
            
            // Allow reset if the account email was verified with an OTP (skips security question),
            // or if the security answer matches.
            boolean otpVerified = otpService.isVerified(Channel.EMAIL, profile.getEmail());
            if (!otpVerified && !isCorrectAnswer(profile, request.getSecurityAnswer())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please verify your email OTP or provide the correct security answer"));
            }

            // Validate new password
            if (request.getNewPassword() == null || request.getNewPassword().length() < 6) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Password must be at least 6 characters"));
            }

            // Update password
            String hashedPassword = PasswordUtil.hashPassword(request.getNewPassword());
            profileService.updatePassword(profile.getId(), hashedPassword);
            if (otpVerified) {
                otpService.consume(Channel.EMAIL, profile.getEmail());
            }
            sessionService.signOutEverywhere(profile.getId());
            attempts.reset(profile.getEmail());

            return ResponseEntity.ok(Map.of("message", "Password reset successfully"));
        } catch (Exception e) {
            log.error("Password reset failed: {}", e.getClass().getSimpleName(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "An error occurred"));
        }
    }
}




