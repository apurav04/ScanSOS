package com.emergencyqr.util;

import java.security.SecureRandom;

/** Generates the random code printed in a QR, so the link reveals nothing about its owner and can't be guessed. */
public final class PublicCodeGenerator {

    // No i, l, o, 0 or 1, so a code can be read off a sticker without mix-ups
    private static final String ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
    private static final int LENGTH = 12;
    private static final SecureRandom RANDOM = new SecureRandom();

    private PublicCodeGenerator() {
    }

    public static String generate() {
        StringBuilder code = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
