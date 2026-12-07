package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.analytics.service.GeoIpImporter;
import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import com.bekotravel.busreservation.support.ApiClient;
import com.bekotravel.busreservation.support.TestData;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Website visitor statistics: anonymous page views, country from the IP, the admin summary. */
class VisitIntegrationTest extends AbstractIntegrationTest {

    private static final String BROWSER = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148";
    private static final String DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36";

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    GeoIpImporter importer;

    ApiClient api;

    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
    }

    @Test
    void countsVisitorsPerDayWithCountryAndWithoutTheFullIp() throws Exception {
        Path csv = Files.createTempFile("dbip", ".csv");
        Files.writeString(csv, """
                "5.0.0.0","5.255.255.255","AL"
                "79.0.0.0","79.63.255.255","IT"
                2a02:8100::,2a02:81ff:ffff:ffff:ffff:ffff:ffff:ffff,DE
                """);
        assertThat(importer.importIfNew(csv)).isEqualTo(3);
        assertThat(importer.importIfNew(csv)).isEqualTo(-1); // same file: skipped

        // Two pages by the same visitor, one by another visitor, plus traffic that must not count.
        view("/", "5.10.20.30", BROWSER, "https://www.google.com/search?q=beko");
        view("/book", "5.10.20.30", BROWSER, null);
        view("/", "79.1.2.3", DESKTOP, null);
        view("/", "2a02:8101:1:2::7", DESKTOP, null);
        view("/", "5.10.20.31", "Googlebot/2.1 (+http://www.google.com/bot.html)", null);
        view("/admin/dashboard", "5.10.20.32", DESKTOP, null);

        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM page_views", Integer.class)).isEqualTo(4);
        Map<String, Object> first = jdbcTemplate.queryForMap(
                "SELECT ip_anonymized, country, device, referrer_host FROM page_views WHERE path = '/book'");
        assertThat(first.get("ip_anonymized")).isEqualTo("5.10.20.0");
        assertThat(first.get("country")).isEqualTo("AL");
        assertThat(first.get("device")).isEqualTo("MOBILE");
        assertThat(jdbcTemplate.queryForObject(
                "SELECT referrer_host FROM page_views WHERE referrer_host IS NOT NULL", String.class))
                .isEqualTo("www.google.com");
        assertThat(jdbcTemplate.queryForObject(
                "SELECT ip_anonymized FROM page_views WHERE country = 'DE'", String.class)).isEqualTo("2a02:8101:1::");
        assertThat(jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM page_views WHERE ip_anonymized LIKE '%.30'", Integer.class)).isZero();

        UserResponse admin = testData.user(RoleName.ADMIN);
        JsonNode report = api.get("/api/v1/reports/visitors", api.login(admin.username(), TestData.PASSWORD)).data();
        assertThat(report.at("/today/visitors").asLong()).isEqualTo(3);
        assertThat(report.at("/today/pageViews").asLong()).isEqualTo(4);
        assertThat(report.at("/today/date").asText()).isEqualTo(LocalDate.now(ZoneId.of("Europe/Tirane")).toString());
        assertThat(report.get("lastDays").size()).isEqualTo(10);
        assertThat(report.at("/lastDays/0/visitors").asLong()).isZero();
        assertThat(report.at("/last30Days/visitors").asLong()).isEqualTo(3);
        assertThat(report.at("/countries/0/country").asText()).isIn("AL", "IT", "DE");
        assertThat(report.get("countries").size()).isEqualTo(3);
        assertThat(report.at("/topPages/0/path").asText()).isEqualTo("/");
    }

    @Test
    void theSummaryIsForAdminsOnly() {
        UserResponse manager = testData.user(RoleName.STORE_MANAGER, testData.store().id());
        ApiClient.Response forbidden = api.get("/api/v1/reports/visitors",
                api.login(manager.username(), TestData.PASSWORD));
        assertThat(forbidden.status()).isEqualTo(403);
        assertThat(api.get("/api/v1/reports/visitors", null).status()).isEqualTo(401);
    }

    @Test
    void rejectsPathsWithQueryStrings() {
        ApiClient.Response bad = api.send("POST", "/api/v1/public/visits", Map.of("path", "/status?ref=RES-1"), null,
                Map.of("User-Agent", BROWSER));
        assertThat(bad.status()).isEqualTo(400);
    }

    private void view(String path, String ip, String userAgent, String referrer) {
        Map<String, Object> body = referrer == null ? Map.of("path", path) : Map.of("path", path, "referrer", referrer);
        ApiClient.Response r = api.send("POST", "/api/v1/public/visits", body, null,
                Map.of("User-Agent", userAgent, "X-Forwarded-For", ip));
        assertThat(r.status()).isEqualTo(204);
    }
}
