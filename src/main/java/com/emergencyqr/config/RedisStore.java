package com.emergencyqr.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Redis-backed key/value store with expiry (e.g. an Upstash database).
 * The bean only exists when spring.data.redis.url is set; without it the services
 * keep their in-memory maps, which is fine for tests and single-run demos.
 */
@Component
@ConditionalOnProperty("spring.data.redis.url")
public class RedisStore {

    private final StringRedisTemplate redis;

    public RedisStore(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public String get(String key) {
        return redis.opsForValue().get(key);
    }

    public void set(String key, String value, Duration ttl) {
        redis.opsForValue().set(key, value, ttl);
    }

    public void delete(String key) {
        redis.delete(key);
    }
}
