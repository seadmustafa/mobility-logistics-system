package com.bekotravel.busreservation.support;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Integration tests run against a REAL PostgreSQL (constraints, partial indexes and row locks matter).
 * <p>
 * By default a Testcontainers PostgreSQL 16 container is started once per JVM. When Docker is unavailable
 * (e.g. some CI sandboxes), set {@code TEST_DATABASE_URL}, {@code TEST_DATABASE_USERNAME} and
 * {@code TEST_DATABASE_PASSWORD} to point at an existing, empty PostgreSQL database instead.
 */
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public abstract class AbstractIntegrationTest {

    private static final String EXTERNAL_URL = System.getenv("TEST_DATABASE_URL");
    private static final PostgreSQLContainer<?> POSTGRES;

    static {
        if (EXTERNAL_URL == null) {
            POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");
            POSTGRES.start();
        } else {
            POSTGRES = null;
        }
    }

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        if (POSTGRES != null) {
            registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
            registry.add("spring.datasource.username", POSTGRES::getUsername);
            registry.add("spring.datasource.password", POSTGRES::getPassword);
        } else {
            registry.add("spring.datasource.url", () -> EXTERNAL_URL);
            registry.add("spring.datasource.username", () -> envOr("TEST_DATABASE_USERNAME", "postgres"));
            registry.add("spring.datasource.password", () -> envOr("TEST_DATABASE_PASSWORD", ""));
        }
    }

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @Autowired
    protected TestData testData;

    /** Every test starts from an empty schema (reference data — roles/permissions — is kept). */
    @BeforeEach
    void cleanDatabase() {
        jdbcTemplate.execute("""
                TRUNCATE TABLE fiscal_receipts, fiscal_counters, page_views, ip_country_ranges, geoip_imports,
                    check_ins, tickets, reservation_seats, reservation_passengers, reservations,
                    journeys, route_stops, routes, bus_seats, buses, store_users, stores, refresh_tokens,
                    audit_logs, user_roles, users CASCADE
                """);
    }

    private static String envOr(String key, String fallback) {
        String value = System.getenv(key);
        return value == null ? fallback : value;
    }
}
