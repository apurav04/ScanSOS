package com.emergencyqr;

import com.emergencyqr.model.EmergencyContact;
import com.emergencyqr.model.EmergencyEvent;
import com.emergencyqr.model.Profile;
import com.emergencyqr.service.EmergencyService;
import com.emergencyqr.service.ProfileService;
import com.emergencyqr.util.PasswordUtil;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.logging.LoggingSystem;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Sends one alert with the "loki" profile on and checks what a fake Loki on this computer receives. */
@SpringBootTest
@ActiveProfiles("loki")
@DirtiesContext
class LokiLoggingTest {

    private static final StringBuffer received = new StringBuffer();
    private static final HttpServer fakeLoki = startFakeLoki();

    @Autowired ProfileService profiles;
    @Autowired EmergencyService emergencies;

    private static HttpServer startFakeLoki() {
        // Another test may have set up logging already, without the loki profile
        LoggingSystem.get(LokiLoggingTest.class.getClassLoader()).cleanUp();
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getByName("localhost"), 0), 0);
            server.createContext("/loki/api/v1/push", exchange -> {
                received.append(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
            });
            server.start();
            // A system property, because logging starts before @DynamicPropertySource values are added
            System.setProperty("app.loki.port", String.valueOf(server.getAddress().getPort()));
            return server;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void useTestServices(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> "jdbc:h2:mem:loki-test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1");
        for (String key : List.of("SCANSOS_DATABASE_URL", "BREVO_API_KEY", "BREVO_SENDER_EMAIL", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET")) {
            registry.add(key, () -> "");
        }
    }

    @AfterAll
    static void stopFakeLoki() {
        fakeLoki.stop(0);
        System.clearProperty("app.loki.port");
    }

    @Test
    void alertReachesLokiWithoutPersonalDetails() throws Exception {
        Profile p = new Profile();
        p.setFirstName("Synthetica");
        p.setLastName("Fixtureson");
        p.setEmail("synthetic." + UUID.randomUUID() + "@example.com");
        p.setDateOfBirth(LocalDate.of(2000, 1, 1));
        p.setPassword(PasswordUtil.hashPassword("fake-password"));
        p.setSecurityQuestion("Fake question");
        p.setSecurityAnswer(PasswordUtil.hashPassword("fake answer"));
        p.setPhotoData(new byte[]{1, 2, 3});
        p.setPhotoContentType("image/png");
        p.setEmergencyContacts(List.of(
                new EmergencyContact("phone", "+1-555-0100", p.getId()),
                new EmergencyContact("email", "synthetic.contact@example.com", p.getId())));
        profiles.createProfile(p);

        EmergencyEvent event = new EmergencyEvent();
        event.setLatitude(12.345678);
        event.setLongitude(77.654321);
        emergencies.triggerEmergency(p.getId(), event);

        String finished = "Alert " + event.getId() + " finished";
        for (int i = 0; i < 150 && !received.toString().contains(finished); i++) {
            Thread.sleep(100);
        }
        assertThat(received.toString()).contains(finished, "scansos")
                .doesNotContain("555-0100", "example.com", "Synthetica", "Fixtureson", "12.345678", "77.654321", "google.com/maps");
    }
}
