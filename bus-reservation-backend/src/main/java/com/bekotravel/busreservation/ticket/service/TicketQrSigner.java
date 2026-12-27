package com.bekotravel.busreservation.ticket.service;

import com.bekotravel.busreservation.common.config.AppProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Base64;
import java.util.Optional;

/**
 * Produces the QR-code payload {@code <ticketNumber>.<signature>}: an HMAC-SHA256 (truncated to 128 bits)
 * over the ticket number. It contains no personal data, and forged/modified codes are rejected at check-in.
 * <p>
 * The printed ticket encodes it inside a link to the staff panel's check-in page
 * ({@code <website>/admin/check-in?qr=<payload>}, website = {@code app.public-site-url}), so the driver's or the office's phone camera opens the
 * check-in straight away; {@link #verify} accepts the bare payload or that link.
 */
@Component
public class TicketQrSigner {

    private static final String ALGORITHM = "HmacSHA256";
    private static final int SIGNATURE_BYTES = 16;
    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKeySpec key;
    private final String checkInPage;

    public TicketQrSigner(AppProperties properties) {
        this(properties, null);
    }

    /**
     * @param publicSiteUrl the website's address ({@code app.public-site-url}, production
     *                      {@code https://bekotravel.al}); empty: the first CORS origin (development: localhost)
     */
    @Autowired
    public TicketQrSigner(AppProperties properties, @Value("${app.public-site-url:}") String publicSiteUrl) {
        String site = publicSiteUrl != null && !publicSiteUrl.isBlank() ? publicSiteUrl.trim()
                : properties.cors().allowedOrigins().isEmpty() ? "" : properties.cors().allowedOrigins().get(0).trim();
        site = site.replaceAll("/+$", "");
        this.checkInPage = site + "/admin/check-in";
        byte[] secret = properties.security().ticketSigningSecret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("TICKET_SIGNING_SECRET must be at least " + MIN_SECRET_BYTES + " bytes");
        }
        this.key = new SecretKeySpec(secret, ALGORITHM);
    }

    public String sign(String ticketNumber) {
        return ticketNumber + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(mac(ticketNumber));
    }

    /** The link printed as the boarding QR code: the check-in page with the signed payload. */
    public String checkInUrl(String ticketNumber) {
        return checkInPage + "?qr=" + URLEncoder.encode(sign(ticketNumber), StandardCharsets.UTF_8);
    }

    /**
     * @param scanned the bare payload, or a link carrying it in its {@code qr} parameter
     * @return the ticket number when the payload carries a valid signature
     */
    public Optional<String> verify(String scanned) {
        String payload = payloadOf(scanned);
        int dot = payload.lastIndexOf('.');
        if (dot <= 0 || dot == payload.length() - 1) {
            return Optional.empty();
        }
        String ticketNumber = payload.substring(0, dot);
        byte[] provided;
        try {
            provided = Base64.getUrlDecoder().decode(payload.substring(dot + 1));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
        return MessageDigest.isEqual(provided, mac(ticketNumber)) ? Optional.of(ticketNumber) : Optional.empty();
    }

    /** The payload inside a scanned check-in link, else the text itself. */
    static String payloadOf(String scanned) {
        String text = scanned == null ? "" : scanned.trim();
        int q = text.indexOf("qr=");
        if (q < 0 || !(text.startsWith("http://") || text.startsWith("https://") || text.startsWith("/"))) {
            return text;
        }
        String value = text.substring(q + 3);
        int end = value.indexOf('&');
        if (end >= 0) {
            value = value.substring(0, end);
        }
        int hash = value.indexOf('#');
        if (hash >= 0) {
            value = value.substring(0, hash);
        }
        try {
            return URLDecoder.decode(value, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return value;
        }
    }

    private byte[] mac(String value) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            return Arrays.copyOf(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)), SIGNATURE_BYTES);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Unable to sign ticket", e);
        }
    }
}
