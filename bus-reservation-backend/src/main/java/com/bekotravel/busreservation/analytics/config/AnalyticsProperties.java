package com.bekotravel.busreservation.analytics.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * Website visitor statistics ({@code app.analytics}).
 *
 * @param enabled        record page views at all
 * @param countryHeader  request header with the visitor's country set by a trusted proxy, e.g.
 *                       {@code CF-IPCountry} behind Cloudflare. Leave empty unless every request passes that
 *                       proxy, because a client can send any header.
 * @param geoipCsv       path to the DB-IP "IP to Country Lite" CSV (optionally .gz) to import at start-up;
 *                       empty = no IP database
 * @param retention      how long page views are kept
 */
@ConfigurationProperties(prefix = "app.analytics")
public record AnalyticsProperties(Boolean enabled, String countryHeader, String geoipCsv, Duration retention) {

    public AnalyticsProperties {
        enabled = enabled == null || enabled;
        countryHeader = countryHeader == null ? "" : countryHeader.trim();
        geoipCsv = geoipCsv == null ? "" : geoipCsv.trim();
        retention = retention == null ? Duration.ofDays(400) : retention;
    }
}
