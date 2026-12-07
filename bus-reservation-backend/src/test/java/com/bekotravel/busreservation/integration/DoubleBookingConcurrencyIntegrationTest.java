package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import com.bekotravel.busreservation.support.ApiClient;
import com.bekotravel.busreservation.support.TestData;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.dao.DuplicateKeyException;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * The most important guarantee of the system: two concurrent requests can never both reserve the same seat
 * on the same journey. Runs against real PostgreSQL over real HTTP.
 */
class DoubleBookingConcurrencyIntegrationTest extends AbstractIntegrationTest {

    private static final int CONTENDERS = 8;

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    ApiClient api;
    TestData.Scenario scenario;
    List<String> tokens;

    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        scenario = testData.scenario(Duration.ofDays(2));
        tokens = new ArrayList<>();
        for (int i = 0; i < CONTENDERS; i++) {
            UserResponse u = testData.user(RoleName.USER);
            tokens.add(api.login(u.username(), TestData.PASSWORD));
        }
    }

    @RepeatedTest(3)
    void exactlyOneOfManyConcurrentRequestsForTheSameSeatSucceeds() throws Exception {
        UUID seat = scenario.seats().get(0).seatId();
        List<ApiClient.Response> results = race(tokens.stream().map(t -> List.of(seat)).toList());

        long created = results.stream().filter(r -> r.status() == 201).count();
        List<ApiClient.Response> rejected = results.stream().filter(r -> r.status() != 201).toList();
        assertThat(created).isEqualTo(1);
        assertThat(rejected).hasSize(CONTENDERS - 1)
                .allSatisfy(r -> {
                    assertThat(r.status()).isEqualTo(409);
                    assertThat(r.errorCode()).isEqualTo("SEAT_ALREADY_RESERVED");
                });
        Integer active = jdbcTemplate.queryForObject(
                "select count(*) from reservation_seats where seat_id = ? and released_at is null", Integer.class, seat);
        assertThat(active).isEqualTo(1);
        assertThat(jdbcTemplate.queryForObject("select count(*) from reservations", Integer.class)).isEqualTo(1);
        assertThat(jdbcTemplate.queryForObject("select count(*) from tickets", Integer.class)).isEqualTo(1);
    }

    @Test
    void overlappingMultiSeatRequestsNeverPartiallySucceed() throws Exception {
        UUID a = scenario.seats().get(0).seatId();
        UUID b = scenario.seats().get(1).seatId();
        UUID c = scenario.seats().get(2).seatId();
        List<ApiClient.Response> results = race(List.of(List.of(a, b), List.of(b, c)));

        assertThat(results.stream().filter(r -> r.status() == 201).count()).isEqualTo(1);
        assertThat(results.stream().filter(r -> r.status() == 409).count()).isEqualTo(1);
        // The loser's non-conflicting seat must not have been kept (whole transaction rolled back).
        Integer active = jdbcTemplate.queryForObject(
                "select count(*) from reservation_seats where released_at is null", Integer.class);
        assertThat(active).isEqualTo(2);
    }

    @Test
    void partialUniqueIndexRejectsASecondActiveAssignmentAtDatabaseLevel() {
        String reservationId = api.post("/api/v1/reservations", Map.of("journeyId", scenario.journey().id(),
                        "passengers", List.of(Map.of("firstName", "A", "lastName", "B")),
                        "seatIds", List.of(scenario.seats().get(0).seatId())), tokens.get(0))
                .data().get("id").asText();
        String insert = """
                insert into reservation_seats (id, reservation_id, journey_id, seat_id, passenger_id, created_at)
                select gen_random_uuid(), reservation_id, journey_id, seat_id, passenger_id, now()
                from reservation_seats where reservation_id = ?::uuid
                """;
        // Bypassing every service-level check: the database itself refuses the double booking.
        assertThatThrownBy(() -> jdbcTemplate.update(insert, reservationId)).isInstanceOf(DuplicateKeyException.class);

        // A released (cancelled) assignment does not block the seat.
        jdbcTemplate.update("update reservation_seats set released_at = now() where reservation_id = ?::uuid",
                reservationId);
        assertThat(jdbcTemplate.update(insert, reservationId)).isEqualTo(1);
    }

    private List<ApiClient.Response> race(List<List<UUID>> seatSets) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(seatSets.size());
        CountDownLatch start = new CountDownLatch(1);
        try {
            List<Future<ApiClient.Response>> futures = new ArrayList<>();
            for (int i = 0; i < seatSets.size(); i++) {
                String token = tokens.get(i);
                List<UUID> seats = seatSets.get(i);
                Callable<ApiClient.Response> call = () -> {
                    start.await();
                    return api.post("/api/v1/reservations", Map.of("journeyId", scenario.journey().id(),
                            "passengers", seats.stream().map(s -> Map.of("firstName", "P", "lastName", "Q")).toList(),
                            "seatIds", seats), token);
                };
                futures.add(pool.submit(call));
            }
            start.countDown();
            List<ApiClient.Response> results = new ArrayList<>();
            for (Future<ApiClient.Response> f : futures) {
                results.add(f.get());
            }
            return results;
        } finally {
            pool.shutdownNow();
        }
    }
}
