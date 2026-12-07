package com.bekotravel.busreservation.support;

import com.bekotravel.busreservation.common.config.AppProperties;

import java.time.Duration;
import java.time.ZoneId;
import java.util.List;

/** AppProperties for plain unit tests (no Spring context). */
public final class TestProperties {

    private TestProperties() {
    }

    public static AppProperties defaults() {
        return new AppProperties(
                new AppProperties.Security(
                        new AppProperties.Jwt("unit-test-jwt-secret-0123456789-abcdefghij", "test-issuer",
                                Duration.ofMinutes(15), Duration.ofDays(7)),
                        new AppProperties.Login(3, Duration.ofMinutes(15)),
                        "unit-test-ticket-secret-0123456789-abcdefgh"),
                new AppProperties.Cors(List.of("http://localhost:3000")),
                new AppProperties.Booking(ZoneId.of("Europe/Tirane"), 10, Duration.ofMinutes(30),
                        Duration.ofHours(24), Duration.ofHours(24), Duration.ofHours(2), 2),
                new AppProperties.Pagination(20, 100),
                new AppProperties.PublicApi(10, 60),
                new AppProperties.Seed(false, null));
    }
}
