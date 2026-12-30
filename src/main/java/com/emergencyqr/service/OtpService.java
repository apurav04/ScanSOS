package com.emergencyqr.service;

import com.emergencyqr.config.RedisStore;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * One-time-password verification for emergency contact phones and emails.
 * When {@code app.otp.fixed-code} is set, every OTP equals that value and nothing is delivered (demo mode).
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final int MAX_ATTEMPTS = 5;
    private static final String PENDING_PREFIX = "otp:pending:";
    private static final String VERIFIED_PREFIX = "otp:verified:";

    public enum Channel {
        PHONE, EMAIL;

        public static Channel from(String value) {
            if (value == null) return null;
            try {
                return Channel.valueOf(value.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                return null;
            }
        }
    }

    public enum VerifyStatus { VERIFIED, INVALID_CODE, EXPIRED_OR_MISSING, TOO_MANY_ATTEMPTS }

    public record VerifyResult(VerifyStatus status, int attemptsRemaining) {}

    private record PendingOtp(String code, Instant expiresAt, int attempts) {}

    private final SecureRandom random = new SecureRandom();
    private final Map<String, PendingOtp> pending = new ConcurrentHashMap<>();
    private final Map<String, Instant> verifiedUntil = new ConcurrentHashMap<>();

    private final String fixedCode;
    private final Duration codeTtl;
    private final Duration verifiedTtl;
    private final EmailService emailService;
    // Null when no Redis is configured: the in-memory maps below are used instead
    private final RedisStore redis;

    public OtpService(@Value("${app.otp.fixed-code:}") String fixedCode,
                      @Value("${app.otp.expiry-minutes:10}") long expiryMinutes,
                      @Value("${app.otp.verified-window-minutes:30}") long verifiedWindowMinutes,
                      EmailService emailService,
                      ObjectProvider<RedisStore> redisProvider) {
        this.fixedCode = fixedCode == null ? "" : fixedCode.trim();
        this.codeTtl = Duration.ofMinutes(expiryMinutes);
        this.verifiedTtl = Duration.ofMinutes(verifiedWindowMinutes);
        this.emailService = emailService;
        this.redis = redisProvider.getIfAvailable();
    }

    public boolean isDemoMode() {
        return !fixedCode.isEmpty();
    }

    public boolean isDemoMode(Channel channel) {
        if (channel == Channel.EMAIL && emailService.isConfigured()) {
            return false;
        }
        return !fixedCode.isEmpty();
    }

    public String getDemoCode() {
        return fixedCode;
    }

    public Duration getCodeTtl() {
        return codeTtl;
    }

    /** Issues a new code for the target, replacing any previous one. */
    public void send(Channel channel, String target, EmailTemplates.OtpPurpose purpose) {
        String key = key(channel, target);
        boolean demo = isDemoMode(channel);
        String code = demo ? fixedCode : String.format("%04d", random.nextInt(10_000));
        if (redis != null) {
            // The key lives a little longer than the code so the stored expiry stays authoritative
            redis.set(PENDING_PREFIX + key, serialize(new PendingOtp(code, Instant.now().plus(codeTtl), 0)),
                    codeTtl.plusSeconds(5));
            redis.delete(VERIFIED_PREFIX + key);
        } else {
            pending.put(key, new PendingOtp(code, Instant.now().plus(codeTtl), 0));
            verifiedUntil.remove(key);
        }

        if (channel == Channel.EMAIL && emailService.isConfigured()) {
            boolean sent = emailService.send(normalize(channel, target),
                    EmailTemplates.otp(purpose, code, codeTtl.toMinutes()));
            if (!sent) {
                throw new RuntimeException("Failed to send verification email. Please try again.");
            }
            log.info("OTP email sent via Brevo");
        } else if (demo) {
            log.info("OTP (demo mode) issued for {}", channel);
        } else {
            log.warn("OTP delivery for {} is not configured; code was generated but not sent", channel);
        }
    }

    public VerifyResult verify(Channel channel, String target, String code) {
        String key = key(channel, target);
        if (redis != null) {
            return verifyRedis(key, code);
        }
        PendingOtp otp = pending.get(key);
        if (otp == null || Instant.now().isAfter(otp.expiresAt())) {
            pending.remove(key);
            return new VerifyResult(VerifyStatus.EXPIRED_OR_MISSING, 0);
        }
        if (otp.attempts() >= MAX_ATTEMPTS) {
            pending.remove(key);
            return new VerifyResult(VerifyStatus.TOO_MANY_ATTEMPTS, 0);
        }
        if (code == null || !otp.code().equals(code.trim())) {
            int attempts = otp.attempts() + 1;
            pending.put(key, new PendingOtp(otp.code(), otp.expiresAt(), attempts));
            return new VerifyResult(VerifyStatus.INVALID_CODE, MAX_ATTEMPTS - attempts);
        }
        pending.remove(key);
        verifiedUntil.put(key, Instant.now().plus(verifiedTtl));
        return new VerifyResult(VerifyStatus.VERIFIED, MAX_ATTEMPTS - otp.attempts());
    }

    private VerifyResult verifyRedis(String key, String code) {
        PendingOtp otp = deserialize(redis.get(PENDING_PREFIX + key));
        Instant now = Instant.now();
        if (otp == null || now.isAfter(otp.expiresAt())) {
            redis.delete(PENDING_PREFIX + key);
            return new VerifyResult(VerifyStatus.EXPIRED_OR_MISSING, 0);
        }
        if (otp.attempts() >= MAX_ATTEMPTS) {
            redis.delete(PENDING_PREFIX + key);
            return new VerifyResult(VerifyStatus.TOO_MANY_ATTEMPTS, 0);
        }
        if (code == null || !otp.code().equals(code.trim())) {
            int attempts = otp.attempts() + 1;
            Duration ttl = Duration.ofMillis(Math.max(1, otp.expiresAt().toEpochMilli() - now.toEpochMilli()));
            redis.set(PENDING_PREFIX + key, serialize(new PendingOtp(otp.code(), otp.expiresAt(), attempts)), ttl);
            return new VerifyResult(VerifyStatus.INVALID_CODE, MAX_ATTEMPTS - attempts);
        }
        redis.delete(PENDING_PREFIX + key);
        redis.set(VERIFIED_PREFIX + key, "1", verifiedTtl);
        return new VerifyResult(VerifyStatus.VERIFIED, MAX_ATTEMPTS - otp.attempts());
    }

    private static String serialize(PendingOtp otp) {
        return otp.code() + "|" + otp.expiresAt().toEpochMilli() + "|" + otp.attempts();
    }

    private static PendingOtp deserialize(String raw) {
        if (raw == null) {
            return null;
        }
        String[] parts = raw.split("\\|");
        if (parts.length != 3) {
            return null;
        }
        try {
            return new PendingOtp(parts[0], Instant.ofEpochMilli(Long.parseLong(parts[1])), Integer.parseInt(parts[2]));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public boolean isVerified(Channel channel, String target) {
        if (redis != null) {
            return redis.get(VERIFIED_PREFIX + key(channel, target)) != null;
        }
        Instant until = verifiedUntil.get(key(channel, target));
        return until != null && Instant.now().isBefore(until);
    }

    /** Clears the verification once it has been used, so it cannot be reused for another registration. */
    public void consume(Channel channel, String target) {
        if (redis != null) {
            redis.delete(VERIFIED_PREFIX + key(channel, target));
        } else {
            verifiedUntil.remove(key(channel, target));
        }
    }

    public static String normalize(Channel channel, String target) {
        if (target == null) return "";
        String t = target.trim();
        if (channel == Channel.EMAIL) {
            return t.toLowerCase(Locale.ROOT);
        }
        String digits = t.replaceAll("[^0-9]", "");
        return t.startsWith("+") ? "+" + digits : digits;
    }

    private static String key(Channel channel, String target) {
        return channel.name() + ":" + normalize(channel, target);
    }
}
