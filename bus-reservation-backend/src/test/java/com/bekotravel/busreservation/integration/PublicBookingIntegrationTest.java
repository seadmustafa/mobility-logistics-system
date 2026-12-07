package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.reservation.service.ReservationHoldService;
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
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** Website bookings without an account: hold → confirm by staff, or hold → expiry. */
class PublicBookingIntegrationTest extends AbstractIntegrationTest {

    private static final String PUBLIC = "/api/v1/public/reservations";
    private static final String PHONE = "+355 69 123 4567";

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    ReservationHoldService holdService;

    ApiClient api;
    TestData.Scenario scenario;
    String adminToken;

    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        scenario = testData.scenario(Duration.ofDays(3));
        UserResponse admin = testData.user(RoleName.ADMIN);
        adminToken = api.login(admin.username(), TestData.PASSWORD);
    }

    @Test
    void visitorBooksWithoutAccountAndSeatsAreHeld() {
        Instant before = Instant.now();
        ApiClient.Response created = book(scenario.journey().id(), 2, PHONE);

        assertThat(created.status()).isEqualTo(201);
        JsonNode data = created.data();
        assertThat(data.get("reservationNumber").asText()).matches("RES-\\d{8}-\\d{6}");
        assertThat(data.get("status").asText()).isEqualTo("PENDING");
        assertThat(Instant.parse(data.get("expiresAt").asText()))
                .isCloseTo(before.plus(Duration.ofHours(2)), within(Duration.ofMinutes(1)));
        assertThat(data.get("totalAmount").decimalValue()).isEqualByComparingTo("130.00");
        assertThat(data.get("contactPhone").asText()).isEqualTo("+355691234567");
        assertThat(data.get("ticketNumber").isNull()).isTrue();
        JsonNode passengers = data.get("passengers");
        assertThat(passengers.size()).isEqualTo(2);
        assertThat(passengers.get(0).get("seatNumber").asText())
                .isNotBlank().isNotEqualTo(passengers.get(1).get("seatNumber").asText());

        // The held seats are taken for everyone else.
        ApiClient.Response details = api.get("/api/v1/journeys/" + scenario.journey().id(), null);
        assertThat(details.data().get("availableSeats").asInt()).isEqualTo(2);

        // Staff see the hold with its contact and source.
        JsonNode summary = findByNumber(data.get("reservationNumber").asText());
        assertThat(summary.get("source").asText()).isEqualTo("WEB");
        assertThat(summary.at("/contact/name").asText()).isEqualTo("Arta Hoxha");
        assertThat(summary.get("expiresAt").isNull()).isFalse();
    }

    @Test
    void lookupNeedsTheBookingPhoneNumber() {
        String number = book(scenario.journey().id(), 1, PHONE).data().get("reservationNumber").asText();

        ApiClient.Response sameNumberOtherFormat = lookup(number.toLowerCase(), "00355-69-123-4567");
        assertThat(sameNumberOtherFormat.status()).isEqualTo(200);
        assertThat(sameNumberOtherFormat.data().get("status").asText()).isEqualTo("PENDING");

        ApiClient.Response wrongPhone = lookup(number, "+355690000000");
        assertThat(wrongPhone.status()).isEqualTo(404);
        assertThat(wrongPhone.errorCode()).isEqualTo("RESERVATION_NOT_FOUND");

        ApiClient.Response unknown = lookup("RES-20000101-000001", "+355691234567");
        assertThat(unknown.status()).isEqualTo(404);
        assertThat(unknown.errorCode()).isEqualTo("RESERVATION_NOT_FOUND");
    }

    @Test
    void rejectsInvalidRequests() {
        ApiClient.Response localPhone = book(scenario.journey().id(), 1, "069 123 4567");
        assertThat(localPhone.status()).isEqualTo(400);
        assertThat(localPhone.errorCode()).isEqualTo("VALIDATION_FAILED");

        ApiClient.Response tooMany = book(scenario.journey().id(), 5, PHONE); // 2x2 bus
        assertThat(tooMany.status()).isEqualTo(409);
        assertThat(tooMany.errorCode()).isEqualTo("NOT_ENOUGH_SEATS");

        ApiClient.Response unknownJourney = book(UUID.randomUUID(), 1, PHONE);
        assertThat(unknownJourney.status()).isEqualTo(404);

        ApiClient.Response noPassengers = api.post(PUBLIC, Map.of("journeyId", scenario.journey().id(),
                "passengers", List.of(), "contactName", "A", "contactPhone", PHONE), null);
        assertThat(noPassengers.status()).isEqualTo(400);
    }

    @Test
    void onePhoneCannotHoldMoreThanTheLimit() {
        assertThat(book(scenario.journey().id(), 1, PHONE).status()).isEqualTo(201);
        assertThat(book(scenario.journey().id(), 1, "+355691234567").status()).isEqualTo(201);

        ApiClient.Response third = book(scenario.journey().id(), 1, "00355691234567");
        assertThat(third.status()).isEqualTo(422);
        assertThat(third.errorCode()).isEqualTo("TOO_MANY_ACTIVE_HOLDS");

        assertThat(book(scenario.journey().id(), 1, "+39 333 123 4567").status()).isEqualTo(201);
    }

    @Test
    void stopsMustBelongToTheRouteAndBeInTravelOrder() {
        JsonNode stops = api.get("/api/v1/journeys/" + scenario.journey().id(), null).data().at("/route/stops");
        String first = stops.get(0).get("id").asText();
        String last = stops.get(2).get("id").asText();

        ApiClient.Response ok = book(scenario.journey().id(), 1, PHONE, Map.of("boardingStopId", first,
                "dropOffStopId", last));
        assertThat(ok.status()).isEqualTo(201);
        assertThat(ok.data().at("/boardingStop/id").asText()).isEqualTo(first);
        assertThat(ok.data().at("/dropOffStop/sequenceNumber").asInt()).isEqualTo(3);
        // The coach's times at the passenger's own stops (offsets 0 and 1200 min on the test route).
        Instant departure = scenario.journey().departureTime();
        assertThat(Instant.parse(ok.data().at("/boardingStop/departureTime").asText())).isCloseTo(departure, within(1, ChronoUnit.SECONDS));
        assertThat(Instant.parse(ok.data().at("/dropOffStop/arrivalTime").asText()))
                .isCloseTo(departure.plus(Duration.ofMinutes(1200)), within(1, ChronoUnit.SECONDS));
        // Staff lists show the passenger's own stops too.
        JsonNode summary = findByNumber(ok.data().get("reservationNumber").asText());
        assertThat(summary.at("/boardingStop/id").asText()).isEqualTo(first);
        assertThat(summary.at("/dropOffStop/city").asText()).isEqualTo("Rome");

        ApiClient.Response reversed = book(scenario.journey().id(), 1, "+390000000001",
                Map.of("boardingStopId", last, "dropOffStopId", first));
        assertThat(reversed.status()).isEqualTo(422);
        assertThat(reversed.errorCode()).isEqualTo("INVALID_STOP_SELECTION");

        ApiClient.Response foreign = book(scenario.journey().id(), 1, "+390000000002",
                Map.of("boardingStopId", UUID.randomUUID().toString()));
        assertThat(foreign.errorCode()).isEqualTo("INVALID_STOP_SELECTION");
    }

    @Test
    void searchGivesTheTimesAtTheTravellersOwnStops() {
        Instant departure = scenario.journey().departureTime();
        JsonNode item = api.get("/api/v1/journeys?origin=Durr%C3%ABs&destination=Rome", null).data()
                .at("/items/0");
        assertThat(item.get("id").asText()).isEqualTo(scenario.journey().id().toString());
        // Durrës is the second stop (departs 60 min after the first), Rome the last (arrives after 1200 min).
        assertThat(Instant.parse(item.get("boardingTime").asText()))
                .isCloseTo(departure.plus(Duration.ofMinutes(60)), within(1, ChronoUnit.SECONDS));
        assertThat(Instant.parse(item.get("dropOffTime").asText()))
                .isCloseTo(departure.plus(Duration.ofMinutes(1200)), within(1, ChronoUnit.SECONDS));

        JsonNode unfiltered = api.get("/api/v1/journeys", null).data().at("/items/0");
        assertThat(unfiltered.get("boardingTime").isNull()).isTrue();
        assertThat(unfiltered.get("dropOffTime").isNull()).isTrue();
    }

    @Test
    void staffConfirmTurnsTheHoldIntoATicket() {
        String number = book(scenario.journey().id(), 2, PHONE).data().get("reservationNumber").asText();
        String id = findByNumber(number).get("id").asText();

        ApiClient.Response confirmed = api.post("/api/v1/reservations/" + id + "/confirm", null, adminToken);
        assertThat(confirmed.status()).isEqualTo(200);
        assertThat(confirmed.data().get("status").asText()).isEqualTo("CONFIRMED");
        assertThat(confirmed.data().get("ticketNumber").asText()).isNotBlank();
        assertThat(confirmed.data().get("confirmedAt").isNull()).isFalse();
        assertThat(confirmed.data().get("expiresAt").isNull()).isTrue();

        ApiClient.Response visitorView = lookup(number, "+355691234567");
        assertThat(visitorView.data().get("status").asText()).isEqualTo("CONFIRMED");
        assertThat(visitorView.data().get("ticketNumber").asText())
                .isEqualTo(confirmed.data().get("ticketNumber").asText());

        ApiClient.Response again = api.post("/api/v1/reservations/" + id + "/confirm", null, adminToken);
        assertThat(again.status()).isEqualTo(422);
        assertThat(again.errorCode()).isEqualTo("RESERVATION_NOT_PENDING");

        // Still holds its seats, now sold.
        assertThat(api.get("/api/v1/journeys/" + scenario.journey().id(), null).data()
                .get("availableSeats").asInt()).isEqualTo(2);
    }

    @Test
    void onlyStaffOfTheJourneyStoreMayConfirm() {
        String number = book(scenario.journey().id(), 1, PHONE).data().get("reservationNumber").asText();
        String id = findByNumber(number).get("id").asText();

        UserResponse customer = testData.user(RoleName.USER);
        String customerToken = api.login(customer.username(), TestData.PASSWORD);
        assertThat(api.post("/api/v1/reservations/" + id + "/confirm", null, customerToken).status())
                .isEqualTo(403);

        UserResponse otherManager = testData.user(RoleName.STORE_MANAGER, testData.store().id());
        String otherToken = api.login(otherManager.username(), TestData.PASSWORD);
        assertThat(api.post("/api/v1/reservations/" + id + "/confirm", null, otherToken).status())
                .isEqualTo(403);

        UserResponse manager = testData.user(RoleName.STORE_MANAGER, scenario.store().id());
        String managerToken = api.login(manager.username(), TestData.PASSWORD);
        assertThat(api.post("/api/v1/reservations/" + id + "/confirm", null, managerToken).status())
                .isEqualTo(200);

        assertThat(api.post("/api/v1/reservations/" + id + "/confirm", null, null).status()).isEqualTo(401);
    }

    @Test
    void unconfirmedHoldExpiresAndReleasesItsSeats() {
        String number = book(scenario.journey().id(), 2, PHONE).data().get("reservationNumber").asText();
        String id = findByNumber(number).get("id").asText();

        assertThat(holdService.expireDueHolds(Instant.now())).isZero(); // not due yet
        assertThat(holdService.expireDueHolds(Instant.now().plus(Duration.ofHours(3)))).isEqualTo(1);

        ApiClient.Response reservation = api.get("/api/v1/reservations/" + id, adminToken);
        assertThat(reservation.data().get("status").asText()).isEqualTo("EXPIRED");
        assertThat(api.get("/api/v1/journeys/" + scenario.journey().id(), null).data()
                .get("availableSeats").asInt()).isEqualTo(4);

        ApiClient.Response lateConfirm = api.post("/api/v1/reservations/" + id + "/confirm", null, adminToken);
        assertThat(lateConfirm.status()).isEqualTo(422);
        assertThat(lateConfirm.errorCode()).isEqualTo("RESERVATION_HOLD_EXPIRED");

        assertThat(lookup(number, "+355691234567").data()
                .get("status").asText()).isEqualTo("EXPIRED");

        // The phone number may book again: the expired hold no longer counts.
        assertThat(book(scenario.journey().id(), 1, PHONE).status()).isEqualTo(201);
        assertThat(book(scenario.journey().id(), 1, PHONE).status()).isEqualTo(201);
    }

    @Test
    void holdNeverOutlivesTheBookingCutoff() {
        TestData.Scenario soon = testData.scenario(Duration.ofMinutes(90));
        Instant departure = soon.journey().departureTime();

        ApiClient.Response created = book(soon.journey().id(), 1, PHONE);

        assertThat(created.status()).isEqualTo(201);
        assertThat(Instant.parse(created.data().get("expiresAt").asText()))
                .isCloseTo(departure.minus(Duration.ofMinutes(30)), within(Duration.ofMillis(1)));
    }

    @Test
    void staffCanExtendOrReleaseAHold() {
        String number = book(scenario.journey().id(), 1, PHONE).data().get("reservationNumber").asText();
        String id = findByNumber(number).get("id").asText();

        Instant before = Instant.now();
        ApiClient.Response extended = api.post("/api/v1/reservations/" + id + "/extend-hold",
                Map.of("minutes", 300), adminToken);
        assertThat(extended.status()).isEqualTo(200);
        assertThat(Instant.parse(extended.data().get("expiresAt").asText()))
                .isCloseTo(before.plus(Duration.ofMinutes(300)), within(Duration.ofMinutes(1)));
        assertThat(holdService.expireDueHolds(Instant.now().plus(Duration.ofHours(3)))).isZero();

        ApiClient.Response released = api.post("/api/v1/reservations/" + id + "/cancel", null, adminToken);
        assertThat(released.status()).isEqualTo(200);
        assertThat(released.data().get("status").asText()).isEqualTo("CANCELLED");
        assertThat(api.get("/api/v1/journeys/" + scenario.journey().id(), null).data()
                .get("availableSeats").asInt()).isEqualTo(4);

        ApiClient.Response extendCancelled = api.post("/api/v1/reservations/" + id + "/extend-hold", null,
                adminToken);
        assertThat(extendCancelled.errorCode()).isEqualTo("RESERVATION_NOT_PENDING");
    }

    @Test
    void holdsAreNotCountedAsRevenue() {
        book(scenario.journey().id(), 2, PHONE);
        ApiClient.Response report = api.get("/api/v1/reports/journeys", adminToken);
        assertThat(report.status()).isEqualTo(200);
        JsonNode row = report.data().at("/items/0");
        assertThat(row.get("reservations").asInt()).isEqualTo(1);
        assertThat(row.get("revenue").decimalValue()).isEqualByComparingTo("0");
    }

    // ------------------------------------------------------------------ helpers

    private ApiClient.Response book(UUID journeyId, int passengers, String phone) {
        return book(journeyId, passengers, phone, Map.of());
    }

    private ApiClient.Response book(UUID journeyId, int passengers, String phone, Map<String, Object> extra) {
        List<Map<String, Object>> people = new ArrayList<>();
        for (int i = 0; i < passengers; i++) {
            people.add(Map.of("firstName", "Passenger" + i, "lastName", "Hoxha"));
        }
        Map<String, Object> body = new HashMap<>(Map.of("journeyId", journeyId, "passengers", people,
                "contactName", "Arta Hoxha", "contactPhone", phone, "contactEmail", "arta@example.com"));
        body.putAll(extra);
        return api.post(PUBLIC, body, null);
    }

    private ApiClient.Response lookup(String number, String phone) {
        return api.post(PUBLIC + "/lookup", Map.of("reservationNumber", number, "phone", phone), null);
    }

    private JsonNode findByNumber(String number) {
        ApiClient.Response list = api.get("/api/v1/reservations?reservationNumber=" + number, adminToken);
        assertThat(list.status()).isEqualTo(200);
        assertThat(list.data().get("totalElements").asLong()).isEqualTo(1);
        return list.data().at("/items/0");
    }
}
