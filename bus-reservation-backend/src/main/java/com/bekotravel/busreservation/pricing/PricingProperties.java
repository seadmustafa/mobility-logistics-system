package com.bekotravel.busreservation.pricing;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Prices by the kilo ({@code app.pricing}), per line: suitcases, parcels and cargo sent on the coaches, and a
 * passenger's extra luggage beyond the free allowance (1 suitcase up to 20 kg and 1 cabin bag).
 *
 * @param cargoRatePerKg line country (IT, FR) → EUR per kg. Italy €1.50, France €2.00.
 */
@ConfigurationProperties(prefix = "app.pricing")
public record PricingProperties(Map<String, BigDecimal> cargoRatePerKg) {

    public PricingProperties {
        if (cargoRatePerKg == null || cargoRatePerKg.isEmpty()) {
            cargoRatePerKg = Map.of("IT", new BigDecimal("1.50"), "FR", new BigDecimal("2.00"));
        }
        // Keys as line codes in upper case, whatever case the configuration used.
        Map<String, BigDecimal> upper = new java.util.HashMap<>();
        cargoRatePerKg.forEach((k, v) -> upper.put(k.toUpperCase(java.util.Locale.ROOT), v));
        cargoRatePerKg = Map.copyOf(upper);
    }
}
