package com.emergencyqr.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Sends transactional emails (OTPs and emergency alerts) via Brevo's HTTP API.
 * When BREVO_API_KEY or BREVO_SENDER_EMAIL is unset, calls are skipped so local demo mode still works.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final URI BREVO_ENDPOINT = URI.create("https://api.brevo.com/v3/smtp/email");

    private final String apiKey;
    private final String senderEmail;
    private final String senderName;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public EmailService(
            @Value("${brevo.api.key:}") String apiKey,
            @Value("${brevo.sender.email:}") String senderEmail,
            @Value("${brevo.sender.name:ScanSOS}") String senderName,
            ObjectMapper objectMapper) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.senderEmail = senderEmail == null ? "" : senderEmail.trim();
        this.senderName = (senderName == null || senderName.isBlank()) ? "ScanSOS" : senderName.trim();
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isEmpty() && !senderEmail.isEmpty();
    }

    public boolean send(String toEmail, EmailTemplates.Email email) {
        if (!isConfigured()) {
            return false;
        }
        try {
            Map<String, Object> payload = Map.of(
                    "sender", Map.of("name", senderName, "email", senderEmail),
                    "to", List.of(Map.of("email", toEmail)),
                    "subject", email.subject(),
                    "htmlContent", email.html(),
                    "textContent", email.text()
            );
            String json = objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder(BREVO_ENDPOINT)
                    .timeout(Duration.ofSeconds(15))
                    .header("accept", "application/json")
                    .header("content-type", "application/json")
                    .header("api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Brevo email sent (status {})", response.statusCode());
                return true;
            }
            log.error("Brevo email failed with status {} ({})", response.statusCode(), errorCode(response.body()));
            return false;
        } catch (Exception e) {
            log.error("Failed to send email via Brevo: {}", e.getClass().getSimpleName(), e);
            return false;
        }
    }

    /** Only the short code, because the full reply could repeat the recipient's address. */
    private static String errorCode(String body) {
        Matcher m = Pattern.compile("\"code\"\\s*:\\s*\"(\\w+)\"").matcher(body);
        return m.find() ? m.group(1) : "no error code";
    }
}
