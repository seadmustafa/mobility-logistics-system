package com.bekotravel.busreservation.payment.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;

/**
 * Seller details and fiscalization settings ({@code app.fiscal}), printed on every ticket and fiscal receipt.
 * The codes come from the registration with the General Directorate of Taxes (e-Fiskalizimi portal).
 *
 * @param enabled          true only when the business is registered for fiscalization and a certificate is
 *                         configured; otherwise receipts are printed as "NOT FISCAL" (tests, development)
 * @param sellerNuis       seller NIPT/NUIS
 * @param sellerName       legal name
 * @param sellerAddress    registered address
 * @param sellerPhone      office phone printed on tickets
 * @param driverPhones     phone numbers of the drivers, printed on tickets (optional)
 * @param sellerEmail      contact e-mail
 * @param transportLicence licence number for international passenger transport
 * @param businessUnitCode business unit (premises) code; the e-Fiskalizimi codes are printed only once set
 * @param tcrCode          electronic cash register (TCR) code
 * @param softwareCode     certified software code
 * @param operatorCode     operator code used when the staff member has none
 * @param certificatePath  PKCS#12 fiscal certificate (from AKSHI) used to sign the NSLF
 * @param certificatePassword its password
 * @param verifyUrl        invoice verification page encoded in the receipt QR code
 * @param vatRate          VAT rate in percent included in ticket prices (default 21)
 * @param vatExemption     legal note printed when the VAT rate is 0 (none by default)
 * @param eurToAll         exchange rate of the day for receipts in euro (Bank of Albania)
 * @param vatOnGross       true (default): VAT = rate × the price paid (€70 at 21% → €14.70, net €55.30);
 *                         false: VAT extracted from the price (€70 at 21% → €12.15, net €57.85)
 */
@ConfigurationProperties(prefix = "app.fiscal")
public record FiscalProperties(boolean enabled, String sellerNuis, String sellerName, String sellerAddress,
                               String sellerPhone, String driverPhones, String sellerEmail, String transportLicence,
                               String businessUnitCode, String tcrCode, String softwareCode, String operatorCode,
                               String certificatePath, String certificatePassword, String verifyUrl,
                               BigDecimal vatRate, String vatExemption, BigDecimal eurToAll, Boolean vatOnGross) {

    public FiscalProperties {
        sellerNuis = or(sellerNuis, "M66524002U");
        sellerName = or(sellerName, "Beko Travel");
        sellerAddress = or(sellerAddress, "Pranë Stadiumit Loro Boriçi, Shkodër");
        sellerPhone = or(sellerPhone, "+355 69 710 0900");
        driverPhones = or(driverPhones, "");
        sellerEmail = or(sellerEmail, "");
        transportLicence = or(transportLicence, "");
        businessUnitCode = or(businessUnitCode, "");
        tcrCode = or(tcrCode, "");
        softwareCode = or(softwareCode, "");
        operatorCode = or(operatorCode, "");
        certificatePath = or(certificatePath, "");
        certificatePassword = certificatePassword == null ? "" : certificatePassword;
        verifyUrl = or(verifyUrl, "https://efiskalizimi-app.tatime.gov.al/invoice-check/#/verify");
        vatRate = vatRate == null ? new BigDecimal("21") : vatRate;
        vatExemption = or(vatExemption, "");
        eurToAll = eurToAll == null ? null : eurToAll;
        vatOnGross = vatOnGross == null ? Boolean.TRUE : vatOnGross;
    }

    private static String or(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }
}
