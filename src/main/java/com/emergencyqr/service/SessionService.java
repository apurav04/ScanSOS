package com.emergencyqr.service;

import com.emergencyqr.model.LoginSession;
import com.emergencyqr.repository.LoginSessionRepository;
import com.emergencyqr.util.PasswordUtil;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

/** Remembers which profile a browser is signed in to, using a random token in a cookie that page scripts can't read. */
@Service
public class SessionService {

    public static final String COOKIE_NAME = "scansos_session";
    private static final Duration LIFETIME = Duration.ofDays(7);

    private final SecureRandom random = new SecureRandom();
    private final LoginSessionRepository sessions;
    private final boolean secureCookie;

    public SessionService(LoginSessionRepository sessions,
                          @Value("${app.frontend.url:http://localhost:3000}") String frontendUrl) {
        this.sessions = sessions;
        this.secureCookie = frontendUrl.startsWith("https://");
    }

    /** Signs a browser in to a profile and returns the cookie to send it. */
    @Transactional
    public ResponseCookie signIn(UUID profileId) {
        sessions.deleteByExpiresAtBefore(Instant.now());
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.save(new LoginSession(hash(token), profileId, Instant.now().plus(LIFETIME)));
        return cookie(token, LIFETIME);
    }

    /** The profile this request is signed in to, if any. */
    public Optional<UUID> currentProfileId(HttpServletRequest request) {
        return token(request)
                .flatMap(token -> sessions.findById(hash(token)))
                .filter(session -> Instant.now().isBefore(session.getExpiresAt()))
                .map(LoginSession::getProfileId);
    }

    /** Ends this browser's session and returns a cookie that clears the old one. */
    public ResponseCookie signOut(HttpServletRequest request) {
        token(request).ifPresent(token -> sessions.deleteById(hash(token)));
        return cookie("", Duration.ZERO);
    }

    /** Signs a profile out of every browser. */
    @Transactional
    public void signOutEverywhere(UUID profileId) {
        sessions.deleteByProfileId(profileId);
    }

    private ResponseCookie cookie(String value, Duration maxAge) {
        // SameSite=Lax stops other websites from sending changes on the owner's behalf
        return ResponseCookie.from(COOKIE_NAME, value)
                .httpOnly(true).secure(secureCookie).sameSite("Lax").path("/").maxAge(maxAge).build();
    }

    private static Optional<String> token(HttpServletRequest request) {
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (COOKIE_NAME.equals(cookie.getName()) && !cookie.getValue().isEmpty()) {
                    return Optional.of(cookie.getValue());
                }
            }
        }
        return Optional.empty();
    }

    // Tokens are long and random, so a plain SHA-256 hash is enough here
    private static String hash(String token) {
        return PasswordUtil.hashToken(token);
    }
}
