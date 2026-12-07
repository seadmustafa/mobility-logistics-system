package com.bekotravel.busreservation.analytics.service;

import com.bekotravel.busreservation.analytics.config.AnalyticsProperties;
import com.bekotravel.busreservation.analytics.dto.PageViewRequest;
import com.bekotravel.busreservation.analytics.dto.VisitorReportResponse;
import com.bekotravel.busreservation.common.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.InetAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Records website page views and builds the visitor statistics. A visitor is identified per day by
 * HMAC-SHA256(secret, day | IP | user agent): the raw IP is never stored, and the hash cannot be linked across
 * days. The IP itself is kept only anonymized (a.b.c.0) together with its country.
 */
@Service
public class VisitService {

    private final AnalyticsProperties properties;
    private final JdbcTemplate jdbc;
    private final GeoIpService geoIp;
    private final ZoneId zone;
    private final byte[] secret;
    private final Clock clock;

    public VisitService(AnalyticsProperties properties, AppProperties app, JdbcTemplate jdbc, GeoIpService geoIp,
                        Clock clock) {
        this.properties = properties;
        this.jdbc = jdbc;
        this.geoIp = geoIp;
        this.zone = app.booking().businessTimezone();
        this.secret = ("visits:" + app.security().ticketSigningSecret()).getBytes(StandardCharsets.UTF_8);
        this.clock = clock;
    }

    /** Stores one page view. Bots and staff pages are ignored. @return whether it was counted */
    public boolean record(PageViewRequest view, HttpServletRequest request) {
        String userAgent = request.getHeader("User-Agent");
        if (!properties.enabled() || ClientInfo.isBot(userAgent) || view.path().startsWith("/admin")) {
            return false;
        }
        InetAddress address = ClientInfo.parse(request.getRemoteAddr());
        Instant now = Instant.now(clock);
        LocalDate day = LocalDate.ofInstant(now, zone);
        jdbc.update("""
                INSERT INTO page_views (viewed_at, view_date, visitor_hash, ip_anonymized, country, path,
                                        referrer_host, device)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, Timestamp.from(now), Date.valueOf(day),
                visitorHash(day, address == null ? "" : address.getHostAddress(), userAgent),
                ClientInfo.anonymize(address), geoIp.country(request, address), view.path(),
                referrerHost(view.referrer(), request.getServerName()), ClientInfo.device(userAgent));
        return true;
    }

    public VisitorReportResponse report() {
        LocalDate today = LocalDate.now(clock.withZone(zone));
        LocalDate from10 = today.minusDays(9);
        LocalDate from30 = today.minusDays(29);

        Map<LocalDate, long[]> perDay = jdbc.query("""
                SELECT view_date, COUNT(DISTINCT visitor_hash), COUNT(*) FROM page_views
                WHERE view_date BETWEEN ? AND ? GROUP BY view_date
                """, rs -> {
            Map<LocalDate, long[]> m = new java.util.HashMap<>();
            while (rs.next()) {
                m.put(rs.getDate(1).toLocalDate(), new long[]{rs.getLong(2), rs.getLong(3)});
            }
            return m;
        }, Date.valueOf(from30), Date.valueOf(today));

        List<VisitorReportResponse.Day> lastDays = new ArrayList<>();
        for (LocalDate d = from10; !d.isAfter(today); d = d.plusDays(1)) {
            long[] v = perDay.getOrDefault(d, new long[2]);
            lastDays.add(new VisitorReportResponse.Day(d, v[0], v[1]));
        }
        long visitors30 = perDay.values().stream().mapToLong(v -> v[0]).sum();
        long views30 = perDay.values().stream().mapToLong(v -> v[1]).sum();

        // Daily distinct visitors, summed per group (consistent with the totals above).
        List<VisitorReportResponse.CountryCount> countries = jdbc.query("""
                SELECT country, SUM(n) FROM (
                    SELECT view_date, country, COUNT(DISTINCT visitor_hash) n FROM page_views
                    WHERE view_date BETWEEN ? AND ? GROUP BY view_date, country) d
                GROUP BY country ORDER BY SUM(n) DESC, country LIMIT 15
                """, (rs, i) -> new VisitorReportResponse.CountryCount(rs.getString(1), rs.getLong(2)),
                Date.valueOf(from30), Date.valueOf(today));
        List<VisitorReportResponse.PageCount> pages = jdbc.query("""
                SELECT path, COUNT(*) FROM page_views WHERE view_date BETWEEN ? AND ?
                GROUP BY path ORDER BY COUNT(*) DESC, path LIMIT 8
                """, (rs, i) -> new VisitorReportResponse.PageCount(rs.getString(1), rs.getLong(2)),
                Date.valueOf(from30), Date.valueOf(today));
        List<VisitorReportResponse.DeviceCount> devices = jdbc.query("""
                SELECT device, SUM(n) FROM (
                    SELECT view_date, device, COUNT(DISTINCT visitor_hash) n FROM page_views
                    WHERE view_date BETWEEN ? AND ? GROUP BY view_date, device) d
                GROUP BY device ORDER BY SUM(n) DESC
                """, (rs, i) -> new VisitorReportResponse.DeviceCount(rs.getString(1), rs.getLong(2)),
                Date.valueOf(from30), Date.valueOf(today));

        return new VisitorReportResponse(lastDays.get(lastDays.size() - 1), lastDays,
                new VisitorReportResponse.Period(from30, today, visitors30, views30), countries, pages, devices);
    }

    /** Deletes page views older than the retention period. @return rows deleted */
    public int purgeOld() {
        return jdbc.update("DELETE FROM page_views WHERE viewed_at < ?",
                Timestamp.from(Instant.now(clock).minus(properties.retention())));
    }

    String visitorHash(LocalDate day, String ip, String userAgent) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            byte[] h = mac.doFinal((day + "|" + ip + "|" + (userAgent == null ? "" : userAgent))
                    .getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /** External referrer host only (no path or query); internal navigation is not a referrer. */
    static String referrerHost(String referrer, String ownHost) {
        if (referrer == null || referrer.isBlank()) {
            return null;
        }
        try {
            String host = URI.create(referrer.trim()).getHost();
            if (host == null) {
                return null;
            }
            host = host.toLowerCase(Locale.ROOT);
            return host.equalsIgnoreCase(ownHost) ? null : (host.length() > 255 ? host.substring(0, 255) : host);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
