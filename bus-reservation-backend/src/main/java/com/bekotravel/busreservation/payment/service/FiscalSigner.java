package com.bekotravel.busreservation.payment.service;

import com.bekotravel.busreservation.payment.config.FiscalProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.Signature;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.HexFormat;

/**
 * Computes the NSLF (IIC, issuer security code) of a receipt, following the Albanian fiscalization technical
 * specification: the fields below are joined with "|", signed with SHA256withRSA using the fiscal certificate's
 * private key (IICSignature), and the NSLF is the MD5 of that signature, as 32 upper-case hex characters.
 * <p>
 * {@code NUIS|IssueDateTime|InvOrdNum|BusinUnitCode|TCRCode|SoftCode|TotPrice}
 * <p>
 * Validate against the tax administration's test environment before production use.
 */
@Slf4j
@Component
public class FiscalSigner {

    /** ISO-8601 with the offset, e.g. 2026-12-08T11:20:00+01:00. */
    public static final DateTimeFormatter ISSUE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ssXXX");

    private final PrivateKey key;

    @Autowired
    public FiscalSigner(FiscalProperties properties) {
        this(properties.enabled() ? load(properties) : null);
    }

    private FiscalSigner(PrivateKey key) {
        this.key = key;
    }

    /** For tests and other key sources. */
    public static FiscalSigner withKey(PrivateKey key) {
        return new FiscalSigner(key);
    }

    public boolean canSign() {
        return key != null;
    }

    public Signed sign(String nuis, OffsetDateTime issuedAt, int ordNumber, String businessUnit, String tcr,
                       String software, BigDecimal total) {
        String data = String.join("|", nuis, ISSUE_TIME.format(issuedAt), Integer.toString(ordNumber),
                businessUnit, tcr, software, total.setScale(2, RoundingMode.HALF_UP).toPlainString());
        try {
            Signature signature = Signature.getInstance("SHA256withRSA");
            signature.initSign(key);
            signature.update(data.getBytes(StandardCharsets.UTF_8));
            byte[] signed = signature.sign();
            byte[] md5 = MessageDigest.getInstance("MD5").digest(signed);
            return new Signed(HexFormat.of().withUpperCase().formatHex(md5),
                    HexFormat.of().withUpperCase().formatHex(signed), data);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Could not sign the fiscal receipt", e);
        }
    }

    /** @param iic NSLF; @param signature IICSignature (hex); @param signedData the string that was signed */
    public record Signed(String iic, String signature, String signedData) {
    }

    private static PrivateKey load(FiscalProperties properties) {
        if (properties.certificatePath().isEmpty()) {
            throw new IllegalStateException("app.fiscal.enabled=true needs app.fiscal.certificate-path");
        }
        try (InputStream in = Files.newInputStream(Path.of(properties.certificatePath()))) {
            KeyStore store = KeyStore.getInstance("PKCS12");
            char[] password = properties.certificatePassword().toCharArray();
            store.load(in, password);
            for (String alias : Collections.list(store.aliases())) {
                if (store.isKeyEntry(alias)) {
                    log.info("Fiscal certificate loaded (alias {})", alias);
                    return (PrivateKey) store.getKey(alias, password);
                }
            }
            throw new IllegalStateException("No private key in " + properties.certificatePath());
        } catch (Exception e) {
            throw new IllegalStateException("Cannot load the fiscal certificate: " + e.getMessage(), e);
        }
    }
}
