package com.bekotravel.busreservation.ticket.service;

import com.bekotravel.busreservation.common.config.AppProperties;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Base64;
import java.util.Optional;

/**
 * Produces the QR-code payload {@code <ticketNumber>.<signature>}: an HMAC-SHA256 (truncated to 128 bits)
 * over the ticket number. It contains no personal data, and forged/modified codes are rejected at check-in.
 */
@Component
public class TicketQrSigner {

    private static final String ALGORITHM = "HmacSHA256";
    private static final int SIGNATURE_BYTES = 16;
    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKeySpec key;

    public TicketQrSigner(AppProperties properties) {
        byte[] secret = properties.security().ticketSigningSecret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("TICKET_SIGNING_SECRET must be at least " + MIN_SECRET_BYTES + " bytes");
        }
        this.key = new SecretKeySpec(secret, ALGORITHM);
    }

    public String sign(String ticketNumber) {
        return ticketNumber + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(mac(ticketNumber));
    }

    /** @return the ticket number when the payload carries a valid signature. */
    public Optional<String> verify(String payload) {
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
