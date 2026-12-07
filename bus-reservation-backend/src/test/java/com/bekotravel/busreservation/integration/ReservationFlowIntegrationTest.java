package com.bekotravel.busreservation.integration;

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

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** End-to-end business flows over HTTP: search → seats → reserve → ticket → cancel / check-in. */
class ReservationFlowIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    ApiClient api;
    TestData.Scenario scenario;
    UserResponse alice;
    UserResponse bob;
    String aliceToken;
    String bobToken;

    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        scenario = testData.scenario(Duration.ofDays(3));
        alice = testData.user(RoleName.USER);
        bob = testData.user(RoleName.USER);
        aliceToken = api.login(alice.username(), TestData.PASSWORD);
        bobToken = api.login(bob.username(), TestData.PASSWORD);
    }

    @Test
    void searchMatchesRouteDirectionAndAvailability() {
        String date = scenario.journey().departureTime().atZone(java.time.ZoneId.of("Europe/Tirane"))
                .toLocalDate().toString();
        ApiClient.Response forward = api.get("/api/v1/journeys?origin=tirana&destination=Rome&date=" + date, null);
        assertThat(forward.status()).isEqualTo(200);
        assertThat(forward.data().get("totalElements").asLong()).isEqualTo(1);
        assertThat(forward.data().at("/items/0/availableSeats").asInt()).isEqualTo(4);

        ApiClient.Response viaStop = api.get("/api/v1/journeys?origin=Durr%C3%ABs&destination=Rome", null);
        assertThat(viaStop.data().get("totalElements").asLong()).isEqualTo(1);

        ApiClient.Response reverse = api.get("/api/v1/journeys?origin=Rome&destination=Tirana", null);
        assertThat(reverse.data().get("totalElements").asLong()).isZero();

        ApiClient.Response tooMany = api.get("/api/v1/journeys?origin=Tirana&passengers=5", null);
        assertThat(tooMany.data().get("totalElements").asLong()).isZero();

        ApiClient.Response details = api.get("/api/v1/journeys/" + scenario.journey().id(), null);
        assertThat(details.data().at("/route/stops").size()).isEqualTo(3);
        assertThat(details.data().get("availableSeats").asInt()).isEqualTo(4);
        assertThat(details.body().toString()).doesNotContain("version");
    }

    @Test
    void userReservesSeatsAndGetsATicket() {
        ApiClient.Response created = reserve(aliceToken, List.of(seat(0), seat(1)));
        assertThat(created.status()).isEqualTo(201);
        JsonNode data = created.data();
        assertThat(data.get("reservationNumber").asText()).matches("RES-\\d{8}-\\d{6}");
        assertThat(data.get("status").asText()).isEqualTo("CONFIRMED");
        assertThat(data.get("totalAmount").decimalValue()).isEqualByComparingTo("130.00");
        assertThat(data.get("passengers").size()).isEqualTo(2);
        assertThat(data.get("userId").asText()).isEqualTo(alice.id().toString());

        JsonNode seats = api.get("/api/v1/journeys/" + scenario.journey().id() + "/seats", null).data();
        assertThat(seats.get("availableSeats").asInt()).isEqualTo(2);
        assertThat(seats.at("/seats/0/status").asText()).isEqualTo("RESERVED");

        String reservationId = data.get("id").asText();
        ApiClient.Response ticket = api.get("/api/v1/reservations/" + reservationId + "/ticket", aliceToken);
        assertThat(ticket.status()).isEqualTo(200);
        assertThat(ticket.data().get("ticketNumber").asText()).startsWith("TKT-");
        String qr = ticket.data().get("qrPayload").asText();
        assertThat(qr).startsWith(ticket.data().get("ticketNumber").asText() + ".");
        assertThat(qr).doesNotContain(alice.lastName());

        Integer audits = jdbcTemplate.queryForObject(
                "select count(*) from audit_logs where action = 'RESERVATION_CREATED' and user_id = ?",
                Integer.class, alice.id());
        assertThat(audits).isEqualTo(1);
    }

    @Test
    void reservingAnAlreadyReservedSeatReturns409() {
        assertThat(reserve(aliceToken, List.of(seat(0))).status()).isEqualTo(201);
        ApiClient.Response second = reserve(bobToken, List.of(seat(0)));
        assertThat(second.status()).isEqualTo(409);
        assertThat(second.errorCode()).isEqualTo("SEAT_ALREADY_RESERVED");
        assertThat(jdbcTemplate.queryForObject("select count(*) from reservations", Integer.class)).isEqualTo(1);
    }

    @Test
    void invalidReservationRequestsAreRejected() {
        ApiClient.Response mismatch = api.post("/api/v1/reservations", Map.of(
                "journeyId", scenario.journey().id(),
                "passengers", List.of(passenger("A"), passenger("B")),
                "seatIds", List.of(seat(0))), aliceToken);
        assertThat(mismatch.errorCode()).isEqualTo("PASSENGER_SEAT_MISMATCH");

        ApiClient.Response duplicate = api.post("/api/v1/reservations", Map.of(
                "journeyId", scenario.journey().id(),
                "passengers", List.of(passenger("A"), passenger("B")),
                "seatIds", List.of(seat(0), seat(0))), aliceToken);
        assertThat(duplicate.errorCode()).isEqualTo("DUPLICATE_SEAT_SELECTION");

        TestData.Scenario other = testData.scenario(Duration.ofDays(4));
        ApiClient.Response foreignSeat = reserve(aliceToken, List.of(other.seats().get(0).seatId()));
        assertThat(foreignSeat.status()).isEqualTo(422);
        assertThat(foreignSeat.errorCode()).isEqualTo("SEAT_NOT_IN_BUS");

        ApiClient.Response forSomeoneElse = api.post("/api/v1/reservations", Map.of(
                "journeyId", scenario.journey().id(), "passengers", List.of(passenger("A")),
                "seatIds", List.of(seat(0)), "customerUserId", bob.id()), aliceToken);
        assertThat(forSomeoneElse.status()).isEqualTo(403);
    }

    @Test
    void usersOnlySeeTheirOwnReservations() {
        String id = reserve(aliceToken, List.of(seat(0))).data().get("id").asText();
        reserve(bobToken, List.of(seat(1)));

        ApiClient.Response bobView = api.get("/api/v1/reservations/" + id, bobToken);
        assertThat(bobView.status()).isEqualTo(403);
        assertThat(bobView.errorCode()).isEqualTo("UNAUTHORIZED_RESERVATION_ACCESS");
        assertThat(api.get("/api/v1/reservations/" + id + "/ticket", bobToken).status()).isEqualTo(403);
        assertThat(api.post("/api/v1/reservations/" + id + "/cancel", null, bobToken).status()).isEqualTo(403);

        ApiClient.Response aliceList = api.get("/api/v1/reservations", aliceToken);
        assertThat(aliceList.data().get("totalElements").asLong()).isEqualTo(1);
        assertThat(aliceList.data().at("/items/0/id").asText()).isEqualTo(id);
    }

    @Test
    void storeManagersAreScopedToTheirStores() {
        String id = reserve(aliceToken, List.of(seat(0))).data().get("id").asText();
        UserResponse assigned = testData.user(RoleName.STORE_MANAGER, scenario.store().id());
        UserResponse unrelated = testData.user(RoleName.STORE_MANAGER, testData.store().id());
        String assignedToken = api.login(assigned.username(), TestData.PASSWORD);
        String unrelatedToken = api.login(unrelated.username(), TestData.PASSWORD);

        assertThat(api.get("/api/v1/reservations/" + id, assignedToken).status()).isEqualTo(200);
        assertThat(api.get("/api/v1/reservations", assignedToken).data().get("totalElements").asLong()).isEqualTo(1);

        assertThat(api.get("/api/v1/reservations/" + id, unrelatedToken).status()).isEqualTo(403);
        assertThat(api.get("/api/v1/reservations", unrelatedToken).data().get("totalElements").asLong()).isZero();
        assertThat(api.get("/api/v1/stores/" + scenario.store().id(), unrelatedToken).errorCode())
                .isEqualTo("STORE_ACCESS_DENIED");

        // Walk-in booking by the assigned manager; the unrelated manager cannot sell on this journey.
        ApiClient.Response walkIn = reserve(assignedToken, List.of(seat(2)));
        assertThat(walkIn.status()).isEqualTo(201);
        assertThat(walkIn.data().get("userId").isNull()).isTrue();
        assertThat(reserve(unrelatedToken, List.of(seat(3))).errorCode()).isEqualTo("STORE_ACCESS_DENIED");
    }

    @Test
    void cancellationReleasesSeatsAndCancelsTicket() {
        String id = reserve(aliceToken, List.of(seat(0))).data().get("id").asText();
        ApiClient.Response cancelled = api.post("/api/v1/reservations/" + id + "/cancel", null, aliceToken);
        assertThat(cancelled.status()).isEqualTo(200);
        assertThat(cancelled.data().get("status").asText()).isEqualTo("CANCELLED");
        assertThat(api.get("/api/v1/reservations/" + id + "/ticket", aliceToken).data().get("status").asText())
                .isEqualTo("CANCELLED");

        ApiClient.Response again = api.post("/api/v1/reservations/" + id + "/cancel", null, aliceToken);
        assertThat(again.errorCode()).isEqualTo("RESERVATION_NOT_CANCELLABLE");

        assertThat(reserve(bobToken, List.of(seat(0))).status()).isEqualTo(201);
        Integer history = jdbcTemplate.queryForObject("select count(*) from reservation_seats where seat_id = ?",
                Integer.class, seat(0));
        assertThat(history).isEqualTo(2);
    }

    @Test
    void customersCannotCancelInsideTheDeadlineButStaffCan() {
        TestData.Scenario soon = testData.scenario(Duration.ofHours(10));
        String id = api.post("/api/v1/reservations", Map.of("journeyId", soon.journey().id(),
                "passengers", List.of(passenger("A")), "seatIds", List.of(soon.seats().get(0).seatId())),
                aliceToken).data().get("id").asText();

        ApiClient.Response customer = api.post("/api/v1/reservations/" + id + "/cancel", null, aliceToken);
        assertThat(customer.status()).isEqualTo(422);
        assertThat(customer.errorCode()).isEqualTo("CANCELLATION_DEADLINE_PASSED");

        UserResponse manager = testData.user(RoleName.STORE_MANAGER, soon.store().id());
        String managerToken = api.login(manager.username(), TestData.PASSWORD);
        assertThat(api.post("/api/v1/reservations/" + id + "/cancel", null, managerToken).status()).isEqualTo(200);
    }

    @Test
    void cancellingAJourneyCancelsItsReservations() {
        String id = reserve(aliceToken, List.of(seat(0))).data().get("id").asText();
        UserResponse admin = testData.user(RoleName.ADMIN);
        String adminToken = api.login(admin.username(), TestData.PASSWORD);

        ApiClient.Response cancel = api.post("/api/v1/journeys/" + scenario.journey().id() + "/cancel", null,
                adminToken);
        assertThat(cancel.status()).isEqualTo(200);
        assertThat(cancel.data().get("status").asText()).isEqualTo("CANCELLED");
        assertThat(api.get("/api/v1/reservations/" + id, aliceToken).data().get("status").asText())
                .isEqualTo("CANCELLED");
        assertThat(reserve(bobToken, List.of(seat(1))).errorCode()).isEqualTo("JOURNEY_NOT_BOOKABLE");
        assertThat(api.get("/api/v1/journeys?origin=Tirana", null).data().get("totalElements").asLong()).isZero();
    }

    @Test
    void checkInFlow() {
        TestData.Scenario soon = testData.scenario(Duration.ofHours(3));
        String reservationId = api.post("/api/v1/reservations", Map.of("journeyId", soon.journey().id(),
                "passengers", List.of(passenger("A")), "seatIds", List.of(soon.seats().get(0).seatId())),
                aliceToken).data().get("id").asText();
        JsonNode ticket = api.get("/api/v1/reservations/" + reservationId + "/ticket", aliceToken).data();
        String ticketNumber = ticket.get("ticketNumber").asText();
        String qr = ticket.get("qrPayload").asText();

        UserResponse manager = testData.user(RoleName.STORE_MANAGER, soon.store().id());
        String managerToken = api.login(manager.username(), TestData.PASSWORD);

        assertThat(api.post("/api/v1/checkins", Map.of("ticketNumber", ticketNumber), aliceToken).status())
                .isEqualTo(403);
        ApiClient.Response tampered = api.post("/api/v1/checkins",
                Map.of("qrPayload", qr.substring(0, qr.length() - 2) + "xx"), managerToken);
        assertThat(tampered.errorCode()).isEqualTo("INVALID_TOKEN");

        ApiClient.Response checkIn = api.post("/api/v1/checkins", Map.of("qrPayload", qr), managerToken);
        assertThat(checkIn.status()).isEqualTo(201);
        assertThat(checkIn.data().get("checkInStatus").asText()).isEqualTo("CHECKED_IN");
        assertThat(checkIn.data().get("ticketStatus").asText()).isEqualTo("USED");

        ApiClient.Response duplicate = api.post("/api/v1/checkins", Map.of("ticketNumber", ticketNumber), managerToken);
        assertThat(duplicate.status()).isEqualTo(409);
        assertThat(duplicate.errorCode()).isEqualTo("ALREADY_CHECKED_IN");

        ApiClient.Response status = api.get("/api/v1/checkins/" + ticketNumber, managerToken);
        assertThat(status.data().get("checkedInBy").asText()).isEqualTo(manager.id().toString());
    }

    @Test
    void checkInIsNotOpenDaysBeforeDeparture() {
        String reservationId = reserve(aliceToken, List.of(seat(0))).data().get("id").asText();
        String ticketNumber = api.get("/api/v1/reservations/" + reservationId + "/ticket", aliceToken)
                .data().get("ticketNumber").asText();
        UserResponse admin = testData.user(RoleName.ADMIN);
        ApiClient.Response r = api.post("/api/v1/checkins", Map.of("ticketNumber", ticketNumber),
                api.login(admin.username(), TestData.PASSWORD));
        assertThat(r.status()).isEqualTo(422);
        assertThat(r.errorCode()).isEqualTo("CHECKIN_NOT_ALLOWED");
    }

    @Test
    void reportsAndAuditLogsAreAvailableToAdmins() {
        reserve(aliceToken, List.of(seat(0), seat(1)));
        UserResponse admin = testData.user(RoleName.ADMIN);
        String adminToken = api.login(admin.username(), TestData.PASSWORD);

        JsonNode reservations = api.get("/api/v1/reports/reservations", adminToken).data();
        assertThat(reservations.get("totalReservations").asLong()).isEqualTo(1);
        assertThat(reservations.get("totalSeats").asLong()).isEqualTo(2);
        assertThat(reservations.at("/revenue/0/amount").decimalValue()).isEqualByComparingTo("130.00");

        JsonNode journeys = api.get("/api/v1/reports/journeys", adminToken).data();
        assertThat(journeys.at("/items/0/seatsSold").asInt()).isEqualTo(2);
        assertThat(journeys.at("/items/0/utilizationPercent").asDouble()).isEqualTo(50.0);

        JsonNode utilization = api.get("/api/v1/reports/seat-utilization", adminToken).data();
        assertThat(utilization.get(0).get("capacity").asLong()).isEqualTo(4);

        UserResponse manager = testData.user(RoleName.STORE_MANAGER, scenario.store().id());
        JsonNode store = api.get("/api/v1/reports/store", api.login(manager.username(), TestData.PASSWORD)).data();
        assertThat(store.size()).isEqualTo(1);
        assertThat(store.get(0).get("seatsSold").asLong()).isEqualTo(2);

        JsonNode audit = api.get("/api/v1/admin/audit-logs?action=RESERVATION_CREATED", adminToken).data();
        assertThat(audit.get("totalElements").asLong()).isEqualTo(1);
    }

    // ------------------------------------------------------------------ helpers

    private UUID seat(int index) {
        return scenario.seats().get(index).seatId();
    }

    private ApiClient.Response reserve(String token, List<UUID> seatIds) {
        List<Map<String, Object>> passengers = seatIds.stream().map(s -> passenger("P")).toList();
        return api.post("/api/v1/reservations", Map.of("journeyId", scenario.journey().id(),
                "passengers", passengers, "seatIds", seatIds), token);
    }

    private static Map<String, Object> passenger(String name) {
        return Map.of("firstName", name, "lastName", "Traveller", "email", "p@example.com",
                "phone", "+355 69 123 4567");
    }
}
