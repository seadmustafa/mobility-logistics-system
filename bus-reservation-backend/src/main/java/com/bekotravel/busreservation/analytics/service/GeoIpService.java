package com.bekotravel.busreservation.analytics.service;

import com.bekotravel.busreservation.analytics.config.AnalyticsProperties;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.net.InetAddress;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * The visitor's country (ISO 3166-1 alpha-2). First from a trusted proxy header when configured (Cloudflare's
 * {@code CF-IPCountry}, or nginx with the GeoIP2 module), otherwise from the {@code ip_country_ranges} table
 * (DB-IP Lite). Lookups are cached in memory; null means unknown.
 */
@Service
public class GeoIpService {

    private static final int CACHE_SIZE = 10_000;

    private final AnalyticsProperties properties;
    private final JdbcTemplate jdbc;
    private final Map<String, Optional<String>> cache = java.util.Collections.synchronizedMap(
            new LinkedHashMap<>(256, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Optional<String>> eldest) {
                    return size() > CACHE_SIZE;
                }
            });

    public GeoIpService(AnalyticsProperties properties, JdbcTemplate jdbc) {
        this.properties = properties;
        this.jdbc = jdbc;
    }

    public String country(HttpServletRequest request, InetAddress address) {
        if (!properties.countryHeader().isEmpty() && request != null) {
            String header = request.getHeader(properties.countryHeader());
            // XX = unknown, T1 = Tor (Cloudflare conventions)
            if (header != null && header.matches("[A-Za-z]{2}") && !header.equalsIgnoreCase("XX")
                    && !header.equalsIgnoreCase("T1")) {
                return header.toUpperCase(Locale.ROOT);
            }
        }
        return lookup(address);
    }

    /** Country of a public IP address from the imported ranges, or null. */
    public String lookup(InetAddress address) {
        if (!ClientInfo.isPublic(address)) {
            return null;
        }
        String ip = address.getHostAddress();
        return cache.computeIfAbsent(ip, key -> Optional.ofNullable(jdbc.query("""
                SELECT CASE WHEN CAST(? AS inet) <= ip_to AND country <> 'ZZ' THEN country END
                FROM ip_country_ranges
                WHERE ip_from <= CAST(? AS inet) AND family(ip_from) = family(CAST(? AS inet))
                ORDER BY ip_from DESC LIMIT 1
                """, rs -> rs.next() ? rs.getString(1) : null, key, key, key))).orElse(null);
    }

    /** Called after a new IP database import. */
    public void clearCache() {
        cache.clear();
    }
}
