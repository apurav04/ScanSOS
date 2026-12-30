package com.emergencyqr.service;

import org.springframework.web.util.HtmlUtils;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Builds the emails ScanSOS sends, each as HTML with a matching plain-text version.
 * Styles are inline and the logo is drawn with table cells, because mail apps strip stylesheets and often block images.
 */
public final class EmailTemplates {

    public record Email(String subject, String text, String html) {}

    /** What a one-time code is for, which decides the wording of its email. */
    public enum OtpPurpose { ACCOUNT, CONTACT, PASSWORD_RESET }

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
    // Seconds keep each subject different, so mail apps don't group separate alerts into one conversation
    private static final DateTimeFormatter SUBJECT_TIME = DateTimeFormatter.ofPattern("d MMM yyyy, h:mm:ss a", Locale.ENGLISH);

    private static final String FONT = "font-family:Arial,Helvetica,sans-serif;";
    private static final String PARAGRAPH = "<p style=\"margin:0 0 16px;font-size:16px;line-height:24px;color:#33415c;\">";

    private EmailTemplates() {
    }

    /** @param mapsLink null when the reporter's location is unknown */
    public static Email emergencyAlert(String personName, ZonedDateTime reportedAt, String mapsLink, Double accuracyMetres) {
        String name = personName.replaceAll("\\s+", " ").trim();
        String safeName = HtmlUtils.htmlEscape(name);
        ZonedDateTime when = reportedAt.withZoneSameInstant(INDIA);
        String date = DATE.format(when);
        String time = TIME.format(when) + " IST";
        String location = mapsLink == null ? "Not shared (exact location unknown)"
                : accuracyMetres == null ? "Shared"
                : "Shared (accurate to about " + Math.round(accuracyMetres) + " m)";

        String subject = "Emergency alert: " + name + " may need help (" + SUBJECT_TIME.format(when) + ")";

        String text = "EMERGENCY ALERT\n\n"
                + "Someone scanned " + name + "'s ScanSOS QR code and reported that they may need help.\n\n"
                + "Date: " + date + "\n"
                + "Time: " + time + "\n"
                + "Location: " + location + "\n"
                + (mapsLink == null ? "" : "Map: " + mapsLink + "\n")
                + "\nWhat to do next\n"
                + "Please try to reach " + name + " right away. If you believe they are in danger, call 112.\n\n"
                + "Sent automatically by ScanSOS\n";

        String button = mapsLink == null ? "" :
                "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 0 24px;\"><tr>"
                + "<td bgcolor=\"#c62828\" style=\"border-radius:8px;\"><a href=\"" + HtmlUtils.htmlEscape(mapsLink) + "\" "
                + "style=\"display:inline-block;padding:14px 24px;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;\">"
                + "Open location in Google Maps</a></td></tr></table>";

        String content = "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 0 16px;\"><tr>"
                + "<td bgcolor=\"#c62828\" style=\"border-radius:12px;padding:5px 12px;font-size:12px;font-weight:bold;color:#ffffff;\">"
                + "EMERGENCY ALERT</td></tr></table>"
                + heading("Someone scanned " + safeName + "&#39;s ScanSOS QR code and reported that they may need help.")
                + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" "
                + "style=\"margin:0 0 24px;border-top:1px solid #dfe5ee;\">"
                + row("Date", date) + row("Time", time) + row("Location", location)
                + "</table>"
                + button
                + "<p style=\"margin:0 0 6px;font-size:16px;font-weight:bold;color:#0f2747;\">What to do next</p>"
                + PARAGRAPH + "Please try to reach <strong>" + safeName + "</strong> right away. If you believe they are in danger, call "
                + "<a href=\"tel:112\" style=\"color:#c62828;font-weight:bold;\">112</a>.</p>";

        return new Email(subject, text, layout(content));
    }

    public static Email otp(OtpPurpose purpose, String code, long expiryMinutes) {
        String subject;
        String title;
        String message;
        switch (purpose) {
            case ACCOUNT -> {
                subject = code + " is your ScanSOS verification code";
                title = "Verify your email";
                message = "Use this code to verify your email and create your ScanSOS profile.";
            }
            case PASSWORD_RESET -> {
                subject = code + " is your ScanSOS password reset code";
                title = "Reset your password";
                message = "Use this code to reset your ScanSOS password.";
            }
            default -> {
                subject = code + " is your ScanSOS contact code";
                title = "Confirm you're an emergency contact";
                message = "Someone wants to add you as their emergency contact on ScanSOS. "
                        + "Share this code with them only if you know them and agree.";
            }
        }
        // An emergency contact has to pass the code on, so the warning is only for the other two
        String warning = purpose == OtpPurpose.CONTACT ? "" : "Never share this code with anyone.";
        String ignore = "If you didn't request this, you can ignore this email.";
        if (purpose == OtpPurpose.CONTACT) {
            ignore = "If you weren't expecting this, you can ignore this email.";
        }

        String text = title + "\n\n" + message + "\n\n"
                + "Code: " + code + "\n\n"
                + "This code expires in " + expiryMinutes + " minutes.\n"
                + (warning.isEmpty() ? "" : warning + "\n")
                + ignore + "\n\n"
                + "Sent automatically by ScanSOS\n";

        String content = heading(HtmlUtils.htmlEscape(title))
                + PARAGRAPH + HtmlUtils.htmlEscape(message) + "</p>"
                + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 0 20px;\"><tr>"
                + "<td align=\"center\" bgcolor=\"#eef3fa\" style=\"border-radius:8px;padding:20px;font-size:36px;line-height:42px;"
                + "font-weight:bold;letter-spacing:10px;color:#0f2747;\">" + HtmlUtils.htmlEscape(code) + "</td></tr></table>"
                + PARAGRAPH + "This code expires in <strong>" + expiryMinutes + " minutes</strong>."
                + (warning.isEmpty() ? "" : " <strong>" + warning + "</strong>") + "</p>"
                + PARAGRAPH + HtmlUtils.htmlEscape(ignore) + "</p>";

        return new Email(subject, text, layout(content));
    }

    private static String heading(String safeHtml) {
        return "<h1 style=\"margin:0 0 16px;font-size:22px;line-height:30px;color:#0f2747;\">" + safeHtml + "</h1>";
    }

    private static String row(String label, String value) {
        String cell = "<td valign=\"top\" style=\"padding:12px 0;border-bottom:1px solid #dfe5ee;font-size:15px;line-height:22px;";
        return "<tr>" + cell + "width:90px;color:#5b6880;\">" + label + "</td>"
                + cell + "font-weight:bold;color:#0f2747;\">" + HtmlUtils.htmlEscape(value) + "</td></tr>";
    }

    private static String layout(String content) {
        return "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head>"
                + "<body style=\"margin:0;padding:0;background:#f2f5f9;\">"
                + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" bgcolor=\"#f2f5f9\"><tr>"
                + "<td align=\"center\" style=\"padding:24px 12px;" + FONT + "\">"
                + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" bgcolor=\"#ffffff\" "
                + "style=\"max-width:560px;border:1px solid #dfe5ee;\">"
                + "<tr><td bgcolor=\"#0f2747\" style=\"padding:18px 24px;\">" + logo() + "</td></tr>"
                + "<tr><td style=\"padding:28px 24px 12px;text-align:left;" + FONT + "\">" + content + "</td></tr>"
                + "<tr><td style=\"padding:16px 24px;border-top:1px solid #dfe5ee;font-size:13px;line-height:20px;color:#5b6880;" + FONT + "\">"
                + "Sent automatically by ScanSOS</td></tr>"
                + "</table></td></tr></table></body></html>";
    }

    /** The QR mark (three corner squares and an amber plus) beside the ScanSOS name. */
    private static String logo() {
        String corner = "<td width=\"14\" height=\"14\" style=\"padding:2px;\">"
                + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"border:2px solid #ffffff;\"><tr>"
                + "<td style=\"padding:2px;\"><table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\"><tr>"
                + "<td width=\"4\" height=\"4\" bgcolor=\"#ffffff\" style=\"font-size:1px;line-height:4px;\">&nbsp;</td>"
                + "</tr></table></td></tr></table></td>";
        String plus = "<td width=\"14\" height=\"14\" align=\"center\" valign=\"middle\" aria-hidden=\"true\" "
                + "style=\"padding:2px;font-size:18px;line-height:12px;font-weight:bold;color:#f2a900;" + FONT + "\">+</td>";
        return "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\"><tr><td>"
                + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\"><tr>" + corner + corner + "</tr>"
                + "<tr>" + corner + plus + "</tr></table></td>"
                + "<td style=\"padding-left:10px;font-size:22px;font-weight:bold;color:#ffffff;" + FONT + "\">"
                + "Scan<span style=\"color:#f2a900;\">SOS</span></td></tr></table>";
    }
}
