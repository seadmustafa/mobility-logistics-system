package com.bekotravel.busreservation.pricing;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Locale;

/**
 * Kilo prices of the two lines. Every trip and shipment runs between Albania and one foreign country: its
 * line is that country, Italy (IT) or France (FR, which includes Genève on the same line).
 */
@Component
public class CargoPricing {

    public static final String CURRENCY = "EUR";

    private final PricingProperties properties;

    public CargoPricing(PricingProperties properties) {
        this.properties = properties;
    }

    /** IT for Italian stops; FR for French and Swiss (Genève) stops; null for Albania. */
    public static String lineOf(String stopCountry) {
        if (stopCountry == null) {
            return null;
        }
        return switch (stopCountry.toUpperCase(Locale.ROOT)) {
            case "IT" -> "IT";
            case "FR", "CH" -> "FR";
            default -> null;
        };
    }

    /** The foreign line of a trip between two stops: whichever end is abroad. */
    public static String lineOf(String countryA, String countryB) {
        String line = lineOf(countryA);
        return line != null ? line : lineOf(countryB);
    }

    public BigDecimal ratePerKg(String line) {
        BigDecimal rate = line == null ? null : properties.cargoRatePerKg().get(line);
        if (rate == null) {
            throw new BusinessException(ErrorCode.CARGO_LINE_NOT_SERVED);
        }
        return rate;
    }

    /** kg × the line's rate, rounded to cents. */
    public BigDecimal price(String line, BigDecimal kg) {
        if (kg == null || kg.signum() <= 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return ratePerKg(line).multiply(kg).setScale(2, RoundingMode.HALF_UP);
    }
}
