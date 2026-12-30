package com.emergencyqr.service;

import com.emergencyqr.service.EmailTemplates.Email;
import com.emergencyqr.service.EmailTemplates.OtpPurpose;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.ZonedDateTime;

import static org.assertj.core.api.Assertions.assertThat;

/** Also saves each email to target/email-previews, so the design can be opened in a browser. */
class EmailTemplatesTest {

    private static final ZonedDateTime WHEN = ZonedDateTime.parse("2026-12-29T05:54:25.610868200Z");
    private static final String MAP = "https://www.google.com/maps/search/?api=1&query=12.500000,77.500000";

    private static void preview(String name, Email email) throws Exception {
        Path dir = Files.createDirectories(Path.of("target", "email-previews"));
        Files.writeString(dir.resolve(name + ".html"), email.html());
    }

    @Test
    void alertShowsIndianDateTimeAndLocation() throws Exception {
        Email email = EmailTemplates.emergencyAlert("Fake Person", WHEN, MAP, 15.2);
        preview("alert", email);

        assertThat(email.subject()).isEqualTo("Emergency alert: Fake Person may need help (29 Dec 2026, 11:24:25 AM)");
        assertThat(email.text()).contains("Date: 29 Dec 2026", "Time: 11:24 AM IST", "accurate to about 15 m", MAP);
        assertThat(email.html()).contains("29 Dec 2026", "11:24 AM IST", MAP.replace("&", "&amp;"));
    }

    @Test
    void alertWithoutLocationHasNoMapButton() throws Exception {
        Email email = EmailTemplates.emergencyAlert("Fake Person", WHEN, null, null);
        preview("alert-no-location", email);

        assertThat(email.html()).contains("Not shared (exact location unknown)").doesNotContain("google.com");
        assertThat(email.text()).contains("Not shared (exact location unknown)").doesNotContain("Map:");
    }

    @Test
    void namesCannotAddHtmlOrExtraSubjectLines() {
        Email email = EmailTemplates.emergencyAlert("<b>Fake</b>\r\nPerson", WHEN, null, null);

        assertThat(email.html()).doesNotContain("<b>Fake").contains("&lt;b&gt;Fake");
        assertThat(email.subject()).doesNotContain("\r", "\n");
    }

    @Test
    void eachCodeEmailSaysWhatItIsFor() throws Exception {
        Email account = EmailTemplates.otp(OtpPurpose.ACCOUNT, "4827", 10);
        Email contact = EmailTemplates.otp(OtpPurpose.CONTACT, "4827", 10);
        Email reset = EmailTemplates.otp(OtpPurpose.PASSWORD_RESET, "4827", 10);
        preview("otp-account", account);
        preview("otp-contact", contact);
        preview("otp-reset", reset);

        assertThat(account.subject()).isEqualTo("4827 is your ScanSOS verification code");
        assertThat(contact.subject()).isEqualTo("4827 is your ScanSOS contact code");
        assertThat(reset.subject()).isEqualTo("4827 is your ScanSOS password reset code");
        assertThat(account.html()).contains("4827", "10 minutes", "Never share this code");
        assertThat(reset.html()).contains("4827", "10 minutes", "Never share this code");
        assertThat(contact.html()).contains("4827", "10 minutes").doesNotContain("Never share this code");
    }
}
