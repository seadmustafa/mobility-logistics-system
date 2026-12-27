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

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The counter: a manager sells a ticket in one step (each passenger with their own stops, passport, phone and
 * extra luggage), and registers, charges and prints shipments; the website calculator requests one.
 */
class CounterSaleAndShipmentIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    ApiClient api;
    TestData.Scenario scenario;
    String managerToken;
    JsonNode stops;

    /** Route Tirana (AL) → Durrës (AL) → Rome (IT, €70); journey price €65. */
    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        scenario = testData.scenario(Duration.ofDays(3));
        jdbcTemplate.update("UPDATE route_stops SET fare = 70 WHERE route_id = ? AND city = 'Rome'",
                scenario.route().id());
        UserResponse manager = testData.user(RoleName.STORE_MANAGER, scenario.store().id());
        managerToken = api.login(manager.username(), TestData.PASSWORD);
        stops = api.get("/api/v1/journeys/" + scenario.journey().id(), null).data().at("/route/stops");
    }

    @Test
    void managerSellsATicketDirectlyWithPerPassengerStopsAndLuggage() throws Exception {
        Map<String, Object> ana = passenger("Ana", "Hoxha", "ab 123 4567", "+355 69 111 2222",
                stops.get(0), stops.get(2), "10");
        Map<String, Object> ben = passenger("Ben", "Hoxha", "AB7654321", "+355 69 333 4444",
                stops.get(0), stops.get(1), null);
        ApiClient.Response sale = api.post("/api/v1/reservations/sale", Map.of("paymentMethod", "CASH",
                "reservation", Map.of("journeyId", scenario.journey().id(), "passengers", List.of(ana, ben),
                        "seatIds", List.of(scenario.seats().get(0).seatId(), scenario.seats().get(1).seatId()))),
                managerToken);
        assertThat(sale.status()).isEqualTo(201);

        JsonNode reservation = sale.data().get("reservation");
        assertThat(reservation.get("status").asText()).isEqualTo("CONFIRMED");
        // Ana: Rome fare €70 + 10 kg × €1.50 = €15; Ben stays in Albania: the journey price €65.
        assertThat(reservation.get("totalAmount").decimalValue()).isEqualByComparingTo("150.00");
        assertThat(sale.data().at("/receipt/totalAmount").decimalValue()).isEqualByComparingTo("150.00");
        assertThat(sale.data().at("/receipt/reservationId").asText()).isEqualTo(reservation.get("id").asText());

        JsonNode first = reservation.get("passengers").get(0);
        assertThat(first.get("passportNumber").asText()).isEqualTo("AB 123 4567");
        assertThat(first.get("phone").asText()).isEqualTo("+355 69 111 2222");
        assertThat(first.at("/boardingStop/city").asText()).isEqualTo("Tirana");
        assertThat(first.at("/dropOffStop/city").asText()).isEqualTo("Rome");
        assertThat(first.get("fare").decimalValue()).isEqualByComparingTo("70");
        assertThat(first.get("extraLuggageKg").decimalValue()).isEqualByComparingTo("10");
        assertThat(first.get("luggageFee").decimalValue()).isEqualByComparingTo("15");
        JsonNode second = reservation.get("passengers").get(1);
        assertThat(second.at("/dropOffStop/city").asText()).isEqualTo("Durrës");
        assertThat(second.get("fare").decimalValue()).isEqualByComparingTo("65");

        // The ticket is printable straight away, with the passport and the luggage line.
        ApiClient.Binary pdf = api.binary("GET", "/api/v1/reservations/" + reservation.get("id").asText()
                + "/ticket.pdf", null, managerToken);
        assertThat(pdf.status()).isEqualTo(200);
        String text = new String(pdf.body(), StandardCharsets.ISO_8859_1);
        assertThat(text).contains("AB 123 4567", "Bagazh shtes\\353 \\226 Ana Hoxha", "(Dur");
        // Production ticket: logo picture, the seller's NIPT, prices with 21% VAT, no test banner, no unset codes.
        assertThat(text).contains("/Subtype /Image", "(NIPT M66524002U)", "(TVSH 21% / VAT 21%)");
        assertThat(text).doesNotContain("JO FISKALE", "xx000xx000", "Kodi i pajisjes");
        Files.write(Path.of("target", "sample-sale-ticket.pdf"), pdf.body());
    }

    @Test
    void saleIsAllOrNothingAndStopsAreValidated() {
        Map<String, Object> reversed = passenger("Ana", "Hoxha", null, null, stops.get(2), stops.get(0), null);
        ApiClient.Response bad = api.post("/api/v1/reservations/sale", Map.of("paymentMethod", "CARD",
                "reservation", Map.of("journeyId", scenario.journey().id(), "passengers", List.of(reversed),
                        "seatIds", List.of(scenario.seats().get(0).seatId()))), managerToken);
        assertThat(bad.errorCode()).isEqualTo("INVALID_STOP_SELECTION");

        Map<String, Object> domesticLuggage = passenger("Ana", "Hoxha", null, null, stops.get(0), stops.get(1), "5");
        ApiClient.Response noLine = api.post("/api/v1/reservations/sale", Map.of("paymentMethod", "CARD",
                "reservation", Map.of("journeyId", scenario.journey().id(), "passengers", List.of(domesticLuggage),
                        "seatIds", List.of(scenario.seats().get(0).seatId()))), managerToken);
        assertThat(noLine.errorCode()).isEqualTo("CARGO_LINE_NOT_SERVED");
        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reservations", Integer.class)).isZero();

        UserResponse customer = testData.user(RoleName.USER);
        String customerToken = api.login(customer.username(), TestData.PASSWORD);
        ApiClient.Response forbidden = api.post("/api/v1/reservations/sale", Map.of("paymentMethod", "CASH",
                "reservation", Map.of("journeyId", scenario.journey().id(),
                        "passengers", List.of(passenger("Ana", "Hoxha", null, null, null, null, null)),
                        "seatIds", List.of(scenario.seats().get(0).seatId()))), customerToken);
        assertThat(forbidden.status()).isEqualTo(403);
    }

    @Test
    void shipmentsArePricedByTheKiloChargedAndPrinted() throws Exception {
        ApiClient.Response france = api.post("/api/v1/shipments", shipment("Paris", "FR", "12.5"), managerToken);
        assertThat(france.status()).isEqualTo(201);
        JsonNode s = france.data();
        assertThat(s.get("shipmentNumber").asText()).matches("SHP-\\d{8}-\\d{6}");
        assertThat(s.get("status").asText()).isEqualTo("ACCEPTED");
        assertThat(s.get("lineCountry").asText()).isEqualTo("FR");
        assertThat(s.get("amount").decimalValue()).isEqualByComparingTo("25.00");
        assertThat(s.get("senderPhone").asText()).isEqualTo("+355691234567");
        assertThat(s.get("paid").asBoolean()).isFalse();

        ApiClient.Response italy = api.post("/api/v1/shipments", shipment("Milano", "IT", "20"), managerToken);
        assertThat(italy.data().get("amount").decimalValue()).isEqualByComparingTo("30.00");
        assertThat(api.post("/api/v1/shipments", shipment("Durrës", "AL", "3"), managerToken).errorCode())
                .isEqualTo("CARGO_LINE_NOT_SERVED");

        // Re-weighed at the counter: the price follows.
        String id = s.get("id").asText();
        Map<String, Object> corrected = shipment("Paris", "FR", "14");
        corrected.put("journeyId", scenario.journey().id());
        JsonNode updated = api.put("/api/v1/shipments/" + id, corrected, managerToken).data();
        assertThat(updated.get("amount").decimalValue()).isEqualByComparingTo("28.00");
        assertThat(updated.at("/journey/id").asText()).isEqualTo(scenario.journey().id().toString());

        ApiClient.Response paid = api.post("/api/v1/shipments/" + id + "/payment", Map.of("method", "CARD"),
                managerToken);
        assertThat(paid.status()).isEqualTo(201);
        assertThat(paid.data().get("paid").asBoolean()).isTrue();
        assertThat(paid.data().at("/receipt/totalAmount").decimalValue()).isEqualByComparingTo("28.00");
        assertThat(paid.data().at("/receipt/shipmentId").asText()).isEqualTo(id);
        assertThat(api.post("/api/v1/shipments/" + id + "/payment", Map.of("method", "CARD"), managerToken)
                .errorCode()).isEqualTo("SHIPMENT_NOT_PAYABLE");
        assertThat(api.put("/api/v1/shipments/" + id, corrected, managerToken).errorCode())
                .isEqualTo("SHIPMENT_NOT_EDITABLE");

        assertThat(api.post("/api/v1/shipments/" + id + "/status", Map.of("status", "DELIVERED"), managerToken)
                .errorCode()).isEqualTo("INVALID_STATUS_TRANSITION");
        assertThat(api.post("/api/v1/shipments/" + id + "/status", Map.of("status", "IN_TRANSIT"), managerToken)
                .data().get("status").asText()).isEqualTo("IN_TRANSIT");

        ApiClient.Binary pdf = api.binary("GET", "/api/v1/shipments/" + id + "/note.pdf", null, managerToken);
        assertThat(pdf.status()).isEqualTo(200);
        String text = new String(pdf.body(), StandardCharsets.ISO_8859_1);
        assertThat(text).startsWith("%PDF-1.4").contains("(FLET\\313-D\\313RGES\\313)", "(FATUR\\313 TATIMORE)",
                s.get("shipmentNumber").asText());
        Files.write(Path.of("target", "sample-shipment.pdf"), pdf.body());

        JsonNode list = api.get("/api/v1/shipments?q=hoxha", managerToken).data();
        assertThat(list.get("totalElements").asInt()).isEqualTo(2);
        assertThat(api.get("/api/v1/shipments?status=IN_TRANSIT", managerToken).data().get("totalElements").asInt())
                .isEqualTo(1);
    }

    @Test
    void theWebsiteCalculatorRequestsAShipmentThatStaffAccept() {
        ApiClient.Response request = api.post("/api/v1/public/shipments", Map.of("firstName", "Arta",
                "lastName", "Hoxha", "passportNumber", "BA1234567", "phone", "0039 333 123 4567",
                "description", "2 valixhe me rroba", "weightKg", "30", "originCity", "Shkodër", "originCountry", "AL",
                "destinationCity", "Lyon", "destinationCountry", "FR"), null);
        assertThat(request.status()).isEqualTo(201);
        assertThat(request.data().get("status").asText()).isEqualTo("REQUESTED");
        assertThat(request.data().get("ratePerKg").decimalValue()).isEqualByComparingTo("2.00");
        assertThat(request.data().get("amount").decimalValue()).isEqualByComparingTo("60.00");

        JsonNode waiting = api.get("/api/v1/shipments?status=REQUESTED", managerToken).data().get("items");
        assertThat(waiting.size()).isEqualTo(1);
        assertThat(waiting.get(0).get("source").asText()).isEqualTo("WEB");
        assertThat(waiting.get(0).get("senderPassport").asText()).isEqualTo("BA1234567");

        // Paying a website request accepts it.
        String id = waiting.get(0).get("id").asText();
        JsonNode paid = api.post("/api/v1/shipments/" + id + "/payment", Map.of("method", "CASH"), managerToken)
                .data();
        assertThat(paid.get("status").asText()).isEqualTo("ACCEPTED");

        UserResponse customer = testData.user(RoleName.USER);
        String customerToken = api.login(customer.username(), TestData.PASSWORD);
        assertThat(api.get("/api/v1/shipments", customerToken).status()).isEqualTo(403);
        assertThat(api.get("/api/v1/shipments", null).status()).isEqualTo(401);
    }

    // ------------------------------------------------------------------ helpers

    private static Map<String, Object> passenger(String first, String last, String passport, String phone,
                                                 JsonNode boarding, JsonNode dropOff, String luggageKg) {
        Map<String, Object> p = new HashMap<>(Map.of("firstName", first, "lastName", last));
        if (passport != null) {
            p.put("passportNumber", passport);
        }
        if (phone != null) {
            p.put("phone", phone);
        }
        if (boarding != null) {
            p.put("boardingStopId", boarding.get("id").asText());
            p.put("dropOffStopId", dropOff.get("id").asText());
        }
        if (luggageKg != null) {
            p.put("extraLuggageKg", luggageKg);
        }
        return p;
    }

    private static Map<String, Object> shipment(String city, String country, String kg) {
        Map<String, Object> body = new HashMap<>(Map.of("senderFirstName", "Arta", "senderLastName", "Hoxha",
                "senderPassport", "BA1234567", "senderPhone", "+355 69 123 4567", "receiverName", "Luan Hoxha",
                "description", "Valixhe me rroba", "weightKg", kg, "originCity", "Shkodër", "originCountry", "AL",
                "destinationCity", city));
        body.put("destinationCountry", country);
        return body;
    }
}
