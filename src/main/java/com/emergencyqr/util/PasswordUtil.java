package com.emergencyqr.util;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

public class PasswordUtil {

    // BCrypt is deliberately slow, so a stolen database can't be guessed quickly
    private static final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public static String hashPassword(String password) {
        return encoder.encode(password);
    }

    /**
     * Checks a password or security answer. Old accounts still hold a plain SHA-256 hash;
     * those keep working until {@link #needsRehash(String)} says to store a BCrypt one instead.
     */
    public static boolean verifyPassword(String password, String hashedPassword) {
        if (hashedPassword != null && hashedPassword.startsWith("$2")) {
            return encoder.matches(password, hashedPassword);
        }
        return sha256(password).equals(hashedPassword);
    }

    /** True while the stored value is still a legacy SHA-256 hash rather than BCrypt. */
    public static boolean needsRehash(String hashedPassword) {
        return hashedPassword == null || !hashedPassword.startsWith("$2");
    }

    /** For long random values like session tokens, where BCrypt's slowness buys nothing. */
    public static String hashToken(String token) {
        return sha256(token);
    }

    private static String sha256(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) {
                    hexString.append('0');
                }
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("Error hashing value", e);
        }
    }
}
