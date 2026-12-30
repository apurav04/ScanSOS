package com.emergencyqr;

import com.emergencyqr.model.EmergencyContact;
import com.emergencyqr.model.Profile;
import com.emergencyqr.service.ProfileService;
import com.emergencyqr.service.SessionService;
import com.emergencyqr.util.PasswordUtil;
import com.zaxxer.hikari.HikariDataSource;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Runs on a throwaway in-memory database with made-up people. Never touches Neon, Brevo or Razorpay. */
@SpringBootTest
@AutoConfigureMockMvc
class ProfileSecurityTest {

    private static final byte[] PHOTO = {1, 2, 3, 4};
    private static final String TEST_DATABASE = "jdbc:h2:mem:security-test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1";

    @Autowired MockMvc mvc;
    @Autowired ProfileService profiles;
    @Autowired HikariDataSource dataSource;

    private String password;
    private Profile owner;
    private Profile stranger;

    @DynamicPropertySource
    static void useTestServices(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> TEST_DATABASE);
        for (String key : List.of("SCANSOS_DATABASE_URL", "BREVO_API_KEY", "BREVO_SENDER_EMAIL", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET")) {
            registry.add(key, () -> "");
        }
    }

    @BeforeEach
    void createPeople() {
        assertThat(dataSource.getJdbcUrl()).isEqualTo(TEST_DATABASE);
        password = UUID.randomUUID().toString();
        owner = createProfile();
        stranger = createProfile();
    }

    private Profile createProfile() {
        Profile p = new Profile();
        p.setFirstName("Fake");
        p.setLastName("Person");
        p.setEmail("synthetic." + UUID.randomUUID() + "@example.com");
        p.setDateOfBirth(LocalDate.of(2000, 1, 1));
        p.setPassword(PasswordUtil.hashPassword(password));
        p.setSecurityQuestion("Fake question");
        p.setSecurityAnswer(PasswordUtil.hashPassword("fake answer"));
        p.setPhotoData(PHOTO);
        p.setPhotoContentType("image/png");
        p.setEmergencyContacts(List.of(
                new EmergencyContact("phone", "+1-555-0100", p.getId()),
                new EmergencyContact("email", "synthetic.contact@example.com", p.getId())));
        return profiles.createProfile(p); // medical notes left empty on purpose: PostgreSQL once rejected that
    }

    private static String json(String... pairs) {
        StringBuilder out = new StringBuilder("{");
        for (int i = 0; i < pairs.length; i += 2) {
            out.append(i > 0 ? "," : "").append('"').append(pairs[i]).append("\":\"").append(pairs[i + 1]).append('"');
        }
        return out.append("}").toString();
    }

    private MvcResult login(String email, String pass) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json("email", email, "password", pass))).andReturn();
    }

    private Cookie signIn(Profile p) throws Exception {
        MvcResult result = login(p.getEmail(), password);
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(result.getResponse().getHeader("Set-Cookie")).contains("HttpOnly", "SameSite=Lax");
        return result.getResponse().getCookie(SessionService.COOKIE_NAME);
    }

    private int resetPassword(String answer, String newPassword) throws Exception {
        return mvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content(json("email", owner.getEmail(), "securityAnswer", answer, "newPassword", newPassword)))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void privateEndpointsNeedTheOwner() throws Exception {
        String id = owner.getId().toString();
        String edit = json("firstName", "Changed", "lastName", "Person");
        MockMultipartFile photo = new MockMultipartFile("photo", "p.png", "image/png", PHOTO);
        Cookie wrongPerson = signIn(stranger);

        for (String path : List.of("/api/profiles/" + id + "/public", "/api/profiles/" + id + "/contacts",
                "/api/profiles/" + id + "/slug", "/api/payments/" + id + "/status", "/api/qr/" + id)) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
            mvc.perform(get(path).cookie(wrongPerson)).andExpect(status().isForbidden());
        }
        for (String path : List.of("/api/payments/" + id + "/create-order", "/api/payments/" + id + "/verify")) {
            mvc.perform(post(path)).andExpect(status().isUnauthorized());
            mvc.perform(post(path).cookie(wrongPerson)).andExpect(status().isForbidden());
        }
        mvc.perform(put("/api/profiles/" + id).contentType(MediaType.APPLICATION_JSON).content(edit))
                .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/profiles/" + id).cookie(wrongPerson).contentType(MediaType.APPLICATION_JSON).content(edit))
                .andExpect(status().isForbidden());
        mvc.perform(multipart("/api/profiles/" + id + "/photo").file(photo)).andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/profiles/" + id + "/photo").file(photo).cookie(wrongPerson))
                .andExpect(status().isForbidden());

        assertThat(profiles.getProfileById(owner.getId()).orElseThrow().getFirstName()).isEqualTo("Fake");
        assertThat(profiles.getProfileById(owner.getId()).orElseThrow().isQrUnlocked()).isFalse();
    }

    @Test
    void ownerCanUseEverythingUntilSigningOut() throws Exception {
        String id = owner.getId().toString();
        Cookie session = signIn(owner);

        mvc.perform(get("/api/profiles/" + id + "/public").cookie(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.profileId").value(id));
        mvc.perform(get("/api/profiles/" + id + "/contacts").cookie(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].phone").value("+1-555-0100"));
        mvc.perform(put("/api/profiles/" + id).cookie(session).contentType(MediaType.APPLICATION_JSON)
                .content(json("firstName", "Changed", "lastName", "Person"))).andExpect(status().isOk());
        mvc.perform(post("/api/payments/" + id + "/create-order").cookie(session)).andExpect(status().isOk());
        mvc.perform(post("/api/payments/" + id + "/verify").cookie(session)).andExpect(status().isOk());
        mvc.perform(get("/api/qr/" + id).cookie(session)).andExpect(status().isOk());

        mvc.perform(multipart("/api/profiles/" + id + "/photo")
                .file(new MockMultipartFile("photo", "p.png", "image/png", new byte[]{9, 9})).cookie(session))
                .andExpect(status().isOk());
        mvc.perform(get("/api/profiles/public/slug/" + owner.getSlug() + "/photo"))
                .andExpect(content().bytes(new byte[]{9, 9}));
        mvc.perform(multipart("/api/profiles/" + id + "/photo")
                        .file(new MockMultipartFile("photo", "p.svg", "image/svg+xml", PHOTO)).cookie(session))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/auth/logout").cookie(session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/profiles/" + id + "/public").cookie(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void scannerSeesThePublicPageAndCanSendAnAlert() throws Exception {
        String body = mvc.perform(get("/api/profiles/public/slug/" + owner.getSlug())).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(body).contains("Fake")
                .doesNotContain(owner.getId().toString(), "555-0100", "synthetic.", "2000-01-01", "localhost:8080/api");

        mvc.perform(get("/api/profiles/public/slug/" + owner.getSlug() + "/photo"))
                .andExpect(status().isOk()).andExpect(content().bytes(PHOTO));

        String alert = "{\"consentGiven\":true,\"latitude\":12.5,\"longitude\":77.5}";
        mvc.perform(post("/api/emergency/" + owner.getId() + "/trigger").contentType(MediaType.APPLICATION_JSON)
                .content(alert)).andExpect(status().isNotFound());
        mvc.perform(post("/api/emergency/" + owner.getSlug() + "/trigger").contentType(MediaType.APPLICATION_JSON)
                .content(alert)).andExpect(status().isOk()).andExpect(jsonPath("$.locationShared").value(true));
    }

    private MvcResult sendAlert(Profile p) throws Exception {
        return mvc.perform(post("/api/emergency/" + p.getSlug() + "/trigger").contentType(MediaType.APPLICATION_JSON)
                .content("{\"consentGiven\":true}")).andReturn();
    }

    @Test
    void alertLimitIsThreePerPersonAndDoesNotBlockOtherProfiles() throws Exception {
        assertThat(owner.getSlug()).isNotEqualTo(stranger.getSlug());
        for (int i = 0; i < 3; i++) {
            assertThat(sendAlert(owner).getResponse().getStatus()).isEqualTo(200);
        }
        MvcResult blocked = sendAlert(owner);
        assertThat(blocked.getResponse().getStatus()).isEqualTo(429);
        assertThat(blocked.getResponse().getContentAsString()).contains("already sent 3 alerts", "15 minutes", "call 112");

        assertThat(sendAlert(stranger).getResponse().getStatus()).isEqualTo(200);
    }

    private static final String SAVED_CONTACT = "{\"phone\":\"+1-555-0100\",\"email\":\"synthetic.contact@example.com\"}";

    private static String contacts(String... contacts) {
        return "{\"contacts\":[" + String.join(",", contacts) + "]}";
    }

    private int ownerPost(String path, Cookie session, String body) throws Exception {
        return mvc.perform(post("/api/profiles/" + owner.getId() + path).cookie(session)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getStatus();
    }

    private void verifyCode(String channel, String target) throws Exception {
        mvc.perform(post("/api/otp/send").contentType(MediaType.APPLICATION_JSON)
                .content(json("channel", channel, "target", target))).andExpect(status().isOk());
        mvc.perform(post("/api/otp/verify").contentType(MediaType.APPLICATION_JSON)
                .content(json("channel", channel, "target", target, "code", "0000"))).andExpect(status().isOk());
    }

    @Test
    void newAccountEndpointsNeedTheOwner() throws Exception {
        String base = "/api/profiles/" + owner.getId();
        Cookie wrongPerson = signIn(stranger);
        mvc.perform(get(base + "/alerts")).andExpect(status().isUnauthorized());
        mvc.perform(get(base + "/alerts").cookie(wrongPerson)).andExpect(status().isForbidden());
        mvc.perform(put(base + "/contacts").cookie(wrongPerson).contentType(MediaType.APPLICATION_JSON)
                .content(contacts(SAVED_CONTACT, SAVED_CONTACT))).andExpect(status().isForbidden());
        mvc.perform(post(base + "/new-qr")).andExpect(status().isUnauthorized());
        assertThat(ownerPost("/new-qr", wrongPerson, "{}")).isEqualTo(403);
        assertThat(ownerPost("/delete", wrongPerson, json("password", password))).isEqualTo(403);
        assertThat(profiles.getProfileById(owner.getId())).isPresent();
    }

    @Test
    void ownerSeesRecentAlertsWithoutReporterDetails() throws Exception {
        String alert = "{\"consentGiven\":true,\"latitude\":12.5,\"longitude\":77.5,\"deviceInfo\":\"fake-device\"}";
        mvc.perform(post("/api/emergency/" + owner.getSlug() + "/trigger").contentType(MediaType.APPLICATION_JSON)
                .content(alert)).andExpect(status().isOk());
        sendAlert(owner);

        String body = mvc.perform(get("/api/profiles/" + owner.getId() + "/alerts").cookie(signIn(owner)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].mapsLink").isEmpty())
                .andExpect(jsonPath("$[1].mapsLink").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("fake-device", "127.0.0.1");
        String reportedAt = body.replaceAll("(?s).*?\"reportedAt\":\"([^\"]+)\".*", "$1");
        assertThat(java.time.Instant.parse(reportedAt))
                .isBetween(java.time.Instant.now().minusSeconds(60), java.time.Instant.now().plusSeconds(5));
    }

    @Test
    void changedContactsMustBeVerifiedAndSavedOnesNeedNoCode() throws Exception {
        Cookie session = signIn(owner);
        String path = "/api/profiles/" + owner.getId() + "/contacts";
        String newEmail = "synthetic." + UUID.randomUUID() + "@example.com";
        String newPhone = "+1555" + (1_000_000 + new java.util.Random().nextInt(8_999_999));
        String added = json("phone", newPhone, "email", newEmail);

        for (String invalid : List.of(contacts(SAVED_CONTACT), contacts(SAVED_CONTACT, SAVED_CONTACT),
                contacts(SAVED_CONTACT, added), contacts(SAVED_CONTACT, json("phone", newPhone, "email", "")),
                contacts(SAVED_CONTACT, "null"), "{}")) {
            mvc.perform(put(path).cookie(session).contentType(MediaType.APPLICATION_JSON).content(invalid))
                    .andExpect(status().isBadRequest());
        }
        assertThat(profiles.getEmergencyContacts(owner.getId())).hasSize(2);

        verifyCode("phone", newPhone);
        verifyCode("email", newEmail);
        mvc.perform(put(path).cookie(session).contentType(MediaType.APPLICATION_JSON).content(contacts(added, SAVED_CONTACT)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].phone").value(newPhone))
                .andExpect(jsonPath("$[0].email").value(newEmail))
                .andExpect(jsonPath("$[1].phone").value("+1-555-0100"));
        assertThat(profiles.getEmergencyContacts(owner.getId())).hasSize(4);
    }

    @Test
    void newQrStopsTheOldOneWorking() throws Exception {
        String oldCode = owner.getSlug();
        assertThat(ownerPost("/new-qr", signIn(owner), "{}")).isEqualTo(200);
        String newCode = profiles.getSlugForProfile(owner.getId()).orElseThrow();

        assertThat(newCode).isNotEqualTo(oldCode);
        assertThat(sendAlert(owner).getResponse().getStatus()).isEqualTo(404);
        mvc.perform(get("/api/profiles/public/slug/" + oldCode)).andExpect(status().isNotFound());
        mvc.perform(get("/api/profiles/public/slug/" + newCode)).andExpect(status().isOk());
        mvc.perform(get("/api/profiles/public/slug/" + newCode + "/photo")).andExpect(content().bytes(PHOTO));
    }

    @Test
    void deletingAnAccountNeedsThePasswordAndRemovesEverything() throws Exception {
        Cookie session = signIn(owner);
        sendAlert(owner);
        String id = owner.getId().toString();

        assertThat(ownerPost("/delete", session, "{}")).isEqualTo(400);
        assertThat(ownerPost("/delete", session, json("password", "wrong-guess"))).isEqualTo(400);
        assertThat(profiles.getProfileById(owner.getId())).isPresent();

        assertThat(ownerPost("/delete", session, json("password", password))).isEqualTo(204);
        try (var connection = dataSource.getConnection(); var statement = connection.createStatement()) {
            for (String table : List.of("profiles WHERE id", "emergency_contacts WHERE profile_id",
                    "profile_photos WHERE profile_id", "emergency_events WHERE profile_id", "login_sessions WHERE profile_id")) {
                try (var rows = statement.executeQuery("SELECT COUNT(*) FROM " + table + " = '" + id + "'")) {
                    rows.next();
                    assertThat(rows.getInt(1)).as(table).isZero();
                }
            }
        }
        mvc.perform(get("/api/profiles/public/slug/" + owner.getSlug())).andExpect(status().isNotFound());
        assertThat(login(owner.getEmail(), password).getResponse().getStatus()).isEqualTo(401);
        assertThat(profiles.getProfileById(stranger.getId())).isPresent();
        assertThat(profiles.getEmergencyContacts(stranger.getId())).hasSize(2);
    }

    @Test
    void passwordResetNeedsTheSecurityAnswerAndSignsOutOldSessions() throws Exception {
        Cookie session = signIn(owner);
        String newPassword = UUID.randomUUID().toString();

        assertThat(resetPassword("wrong", newPassword)).isEqualTo(401);
        assertThat(login(owner.getEmail(), newPassword).getResponse().getStatus()).isEqualTo(401);

        assertThat(resetPassword("Fake Answer", newPassword)).isEqualTo(200);
        mvc.perform(get("/api/profiles/" + owner.getId() + "/public").cookie(session))
                .andExpect(status().isUnauthorized());
        assertThat(login(owner.getEmail(), newPassword).getResponse().getStatus()).isEqualTo(200);
    }

    @Test
    void guessingIsBlockedAfterFiveFailures() throws Exception {
        for (int i = 0; i < 5; i++) {
            assertThat(login(owner.getEmail(), "wrong-guess").getResponse().getStatus()).isEqualTo(401);
        }
        assertThat(login(owner.getEmail(), password).getResponse().getStatus()).isEqualTo(429);
        assertThat(resetPassword("fake answer", "another-one")).isEqualTo(429);
    }

    @Test
    void passwordResetWorksWithEmailOtpSkippingSecurityQuestion() throws Exception {
        Cookie session = signIn(owner);
        String newPassword = UUID.randomUUID().toString();

        mvc.perform(post("/api/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                        .content(json("email", owner.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.otpSent").value(true));

        mvc.perform(post("/api/otp/verify").contentType(MediaType.APPLICATION_JSON)
                        .content(json("channel", "email", "target", owner.getEmail(), "code", "0000")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(true));

        // Reset without providing securityAnswer
        mvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                        .content(json("email", owner.getEmail(), "newPassword", newPassword)))
                .andExpect(status().isOk());

        mvc.perform(get("/api/profiles/" + owner.getId() + "/public").cookie(session))
                .andExpect(status().isUnauthorized());
        assertThat(login(owner.getEmail(), newPassword).getResponse().getStatus()).isEqualTo(200);
    }

    @Test
    void profileCreationRejectsUnverifiedAccountEmail() throws Exception {
        MockMultipartFile photo = new MockMultipartFile("photo", "p.png", "image/png", PHOTO);
        mvc.perform(multipart("/api/profiles").file(photo)
                        .param("firstName", "Fake")
                        .param("lastName", "Person")
                        .param("email", "unverified@example.com")
                        .param("password", "secret123")
                        .param("cityArea", "Fake")
                        .param("securityQuestion", "q")
                        .param("securityAnswer", "a")
                        .param("dateOfBirth", "2000-01-01")
                        .param("emergencyPhones", "+1-555-0100")
                        .param("emergencyEmails", "synthetic.contact@example.com"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Account email has not been verified"));
    }
}
