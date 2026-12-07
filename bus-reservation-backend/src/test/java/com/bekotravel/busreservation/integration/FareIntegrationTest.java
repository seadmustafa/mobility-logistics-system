package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.route.dto.RouteStopRequest;
import com.bekotravel.busreservation.route.service.RouteService;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import com.bekotravel.busreservation.support.ApiClient;
import com.bekotravel.busreservation.support.TestData;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Fares by stop: a ticket between Albania and a stop abroad costs that stop's fare (Italy line: up to Brescia
 * €60, beyond €70); between two stops abroad the higher fare; without stops the journey's full-line price.
 */
class FareIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    RouteService routeService;

    ApiClient api;
    TestData.Scenario scenario;
    UUID journeyId;

    /** Tirana (AL) → Durrës (AL) → Brescia (IT, €60) → Rome (IT, €70); the journey's price is €65. */
    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        scenario = testData.scenario(Duration.ofDays(3));
        journeyId = scenario.journey().id();
        UUID routeId = scenario.route().id();
        jdbcTemplate.update("UPDATE route_stops SET sequence_number = 4, fare = 70 WHERE route_id = ? "
                + "AND city = 'Rome'", routeId);
        routeService.addStop(routeId, new RouteStopRequest("Brescia", "Brescia", "IT", 3, 1000, 1005,
                new BigDecimal("60.00")));
    }

    @Test
    void searchShowsTheFareBetweenTheSearchedCities() {
        assertThat(price("origin=Tirana&destination=Brescia")).isEqualByComparingTo("60");
        assertThat(price("origin=Durr%C3%ABs&destination=Rome")).isEqualByComparingTo("70");
        assertThat(price("destination=Brescia")).isEqualByComparingTo("60");
        assertThat(price("origin=Brescia&destination=Rome")).isEqualByComparingTo("70");
        assertThat(price("origin=Tirana&destination=Durr%C3%ABs")).isEqualByComparingTo("65");
        assertThat(price("size=5")).isEqualByComparingTo("65");
    }

    @Test
    void theHoldIsPricedByItsStops() {
        JsonNode stops = api.get("/api/v1/journeys/" + journeyId, null).data().at("/route/stops");
        assertThat(stops.get(2).get("city").asText()).isEqualTo("Brescia");
        assertThat(stops.get(2).get("fare").decimalValue()).isEqualByComparingTo("60");
        assertThat(stops.get(0).get("fare").isNull()).isTrue();

        assertThat(hold(2, stops.get(0), stops.get(2)).get("totalAmount").decimalValue())
                .isEqualByComparingTo("120");
        assertThat(hold(1, stops.get(1), stops.get(3)).get("totalAmount").decimalValue())
                .isEqualByComparingTo("70");
        assertThat(hold(1, null, null).get("totalAmount").decimalValue()).isEqualByComparingTo("65");
    }

    @Test
    void routeStopsCarryTheirFare() {
        List<BigDecimal> fares = routeService.listStops(scenario.route().id()).stream()
                .map(s -> s.fare()).toList();
        assertThat(fares).hasSize(4);
        assertThat(fares.get(0)).isNull();
        assertThat(fares.get(2)).isEqualByComparingTo("60");
        assertThat(fares.get(3)).isEqualByComparingTo("70");
    }

    private BigDecimal price(String query) {
        JsonNode items = api.get("/api/v1/journeys?" + query, null).data().get("items");
        assertThat(items.size()).isEqualTo(1);
        return items.get(0).get("price").decimalValue();
    }

    private JsonNode hold(int passengers, JsonNode boarding, JsonNode dropOff) {
        List<Map<String, String>> people = new java.util.ArrayList<>();
        for (int i = 0; i < passengers; i++) {
            people.add(Map.of("firstName", "Passenger" + i, "lastName", "Hoxha"));
        }
        Map<String, Object> body = new HashMap<>(Map.of("journeyId", journeyId, "passengers", people,
                "contactName", "Arta Hoxha", "contactPhone", "+355 69 123 45" + (10 + passengers)
                        + (boarding == null ? "0" : boarding.get("sequenceNumber").asText())));
        if (boarding != null) {
            body.put("boardingStopId", boarding.get("id").asText());
            body.put("dropOffStopId", dropOff.get("id").asText());
        }
        ApiClient.Response r = api.post("/api/v1/public/reservations", body, null);
        assertThat(r.status()).isEqualTo(201);
        return r.data();
    }
}
