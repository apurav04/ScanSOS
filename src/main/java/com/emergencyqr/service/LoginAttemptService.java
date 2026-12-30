package com.emergencyqr.service;

import com.emergencyqr.config.RedisStore;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Slows down guessing: after 5 wrong passwords or security answers, an email is blocked for 15 minutes. */
@Service
public class LoginAttemptService {

    private static final int MAX_FAILURES = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);
    private static final String REDIS_PREFIX = "login:failures:";

    private record Failures(int count, Instant until) {
    }

    private final Map<String, Failures> failures = new ConcurrentHashMap<>();

    @Autowired
    private ObjectProvider<RedisStore> redisProvider;

    // Null when no Redis is configured: the in-memory map above is used instead
    private RedisStore redis() {
        return redisProvider.getIfAvailable();
    }

    public boolean isBlocked(String email) {
        RedisStore redis = redis();
        if (redis != null) {
            Failures f = read(redis, key(email));
            return f != null && f.count() >= MAX_FAILURES && Instant.now().isBefore(f.until());
        }
        Failures f = failures.get(key(email));
        return f != null && f.count() >= MAX_FAILURES && Instant.now().isBefore(f.until());
    }

    public void recordFailure(String email) {
        RedisStore redis = redis();
        if (redis != null) {
            Instant now = Instant.now();
            Failures f = read(redis, key(email));
            int count = f == null || now.isAfter(f.until()) ? 1 : f.count() + 1;
            // The stored "until" decides when the block ends; the key's TTL just cleans up afterwards
            redis.set(REDIS_PREFIX + key(email), count + "|" + now.plus(WINDOW).toEpochMilli(),
                    WINDOW.plusMinutes(1));
            return;
        }
        Instant now = Instant.now();
        failures.values().removeIf(f -> now.isAfter(f.until()));
        failures.merge(key(email), new Failures(1, now.plus(WINDOW)),
                (old, first) -> new Failures(old.count() + 1, now.plus(WINDOW)));
    }

    public void reset(String email) {
        RedisStore redis = redis();
        if (redis != null) {
            redis.delete(REDIS_PREFIX + key(email));
        } else {
            failures.remove(key(email));
        }
    }

    private static Failures read(RedisStore redis, String email) {
        String raw = redis.get(REDIS_PREFIX + email);
        if (raw == null) {
            return null;
        }
        String[] parts = raw.split("\\|");
        if (parts.length != 2) {
            return null;
        }
        try {
            return new Failures(Integer.parseInt(parts[0]), Instant.ofEpochMilli(Long.parseLong(parts[1])));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String key(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
