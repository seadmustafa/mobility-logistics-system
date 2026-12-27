package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import com.bekotravel.busreservation.support.ApiClient;
import com.bekotravel.busreservation.support.TestData;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.Signature;
import java.security.cert.Certificate;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Payment on board / at the office → fiscal receipt (numbered, NSLF signed) → printable ticket PDF. */
class PaymentIntegrationTest extends AbstractIntegrationTest {

    private static final String PHONE = "+355 69 123 4567";
    private static final String PASSWORD = "test-cert-password";
    private static Path certificate;

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    ApiClient api;
    TestData.Scenario scenario;
    String adminToken;

    /** A self-signed PKCS#12 "fiscal certificate" made with the JDK's keytool. */
    @BeforeAll
    static void createCertificate() throws Exception {
        if (certificate != null) {
            return;
        }
        Path dir = Files.createTempDirectory("fiscal");
        certificate = dir.resolve("fiscal.p12");
        String keytool = Path.of(System.getProperty("java.home"), "bin", "keytool").toString();
        Process process = new ProcessBuilder(keytool, "-genkeypair", "-alias", "fiscal", "-keyalg", "RSA",
                "-keysize", "2048", "-dname", "CN=Test Fiscal, O=Beko Travel, C=AL", "-validity", "30",
                "-storetype", "PKCS12", "-keystore", certificate.toString(), "-storepass", PASSWORD,
                "-keypass", PASSWORD).redirectErrorStream(true).start();
        assertThat(process.waitFor()).isZero();
    }

    @DynamicPropertySource
    static void fiscal(DynamicPropertyRegistry registry) throws Exception {
        createCertificate();
        registry.add("app.fiscal.enabled", () -> "true");
        registry.add("app.fiscal.certificate-path", () -> certificate.toString());
        registry.add("app.fiscal.certificate-password", () -> PASSWORD);
        registry.add("app.fiscal.seller-nuis", () -> "L12345678A");
        registry.add("app.fiscal.business-unit-code", () -> "bu123bu123");
        registry.add("app.fiscal.tcr-code", () -> "tc123tc123");
        registry.add("app.fiscal.software-code", () -> "sw123sw123");
        registry.add("app.fiscal.operator-code", () -> "op123op123");
        registry.add("app.fiscal.eur-to-all", () -> "98.50");
    }

    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        scenario = testData.scenario(Duration.ofDays(3));
        UserResponse admin = testData.user(RoleName.ADMIN);
        adminToken = api.login(admin.username(), TestData.PASSWORD);
    }

    @Test
    void paymentIssuesASignedNumberedReceiptAndThePrintableTicket() throws Exception {
        UUID id = confirmedBooking(2);
        int year = OffsetDateTime.now(ZoneId.of("Europe/Tirane")).getYear();

        // Not paid yet: no receipt, no ticket PDF.
        assertThat(api.get(receiptPath(id), adminToken).data().isNull()).isTrue();
        ApiClient.Binary early = api.binary("GET", "/api/v1/reservations/" + id + "/ticket.pdf", null, adminToken);
        assertThat(early.status()).isEqualTo(422);
        ApiClient.Binary earlyPdf = api.binary("GET", "/api/v1/reservations/" + id + "/ticket.pdf", null,
                adminToken, "application/pdf, application/json;q=0.9, */*;q=0.8");
        assertThat(earlyPdf.status()).isEqualTo(422);
        assertThat(new String(earlyPdf.body(), java.nio.charset.StandardCharsets.UTF_8)).contains("TICKET_NOT_PAID");

        ApiClient.Response paid = pay(id, "CASH");
        assertThat(paid.status()).isEqualTo(201);
        JsonNode r = paid.data();
        assertThat(r.get("receiptNumber").asText()).isEqualTo("1/" + year + "/tc123tc123");
        assertThat(r.get("fiscalStatus").asText()).isEqualTo("PENDING");
        assertThat(r.get("totalAmount").decimalValue()).isEqualByComparingTo("130.00");
        // Prices include VAT, 21% of the price paid: 130.00 = 102.70 + 27.30.
        assertThat(r.get("vatRate").decimalValue()).isEqualByComparingTo("21");
        assertThat(r.get("netAmount").decimalValue()).isEqualByComparingTo("102.70");
        assertThat(r.get("vatAmount").decimalValue()).isEqualByComparingTo("27.30");
        assertThat(r.get("exchangeRate").decimalValue()).isEqualByComparingTo("98.50");
        assertThat(r.get("vatExemption").isNull()).isTrue();
        String iic = r.get("iic").asText();
        assertThat(iic).matches("[0-9A-F]{32}");
        assertThat(r.get("verifyUrl").asText())
                .startsWith("https://efiskalizimi-app.tatime.gov.al/invoice-check/#/verify?iic=" + iic)
                .contains("&tin=L12345678A", "&ord=1", "&bu=bu123bu123", "&cr=tc123tc123", "&sw=sw123sw123",
                        "&prc=130.00");

        // The NSLF is the MD5 of an RSA-SHA256 signature over the receipt's fields, made with the certificate.
        Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT iic_signature, issued_at FROM fiscal_receipts WHERE reservation_id = ?", id);
        byte[] signature = HexFormat.of().parseHex((String) row.get("iic_signature"));
        assertThat(HexFormat.of().withUpperCase().formatHex(MessageDigest.getInstance("MD5").digest(signature)))
                .isEqualTo(iic);
        String issued = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ssXXX").format(
                ((java.sql.Timestamp) row.get("issued_at")).toInstant().atZone(ZoneId.of("Europe/Tirane")));
        Signature verifier = Signature.getInstance("SHA256withRSA");
        verifier.initVerify(publicCertificate());
        verifier.update(String.join("|", "L12345678A", issued, "1", "bu123bu123", "tc123tc123", "sw123sw123",
                "130.00").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        assertThat(verifier.verify(signature)).isTrue();

        // Once only, and the next receipt gets the next number.
        assertThat(pay(id, "CARD").errorCode()).isEqualTo("PAYMENT_ALREADY_RECORDED");
        UUID second = confirmedBooking(1);
        assertThat(pay(second, "CARD").data().get("receiptNumber").asText()).isEqualTo("2/" + year + "/tc123tc123");

        // The printable ticket: one page per passenger, the fiscal invoice on page 1.
        ApiClient.Binary pdf = api.binary("GET", "/api/v1/reservations/" + id + "/ticket.pdf", null, adminToken);
        assertThat(pdf.status()).isEqualTo(200);
        assertThat(pdf.contentType()).startsWith("application/pdf");
        String text = new String(pdf.body(), java.nio.charset.StandardCharsets.ISO_8859_1);
        assertThat(text).startsWith("%PDF-1.4").contains("/Count 2", "(FATUR\\313 TATIMORE)", "(L12345678A)",
                "(1/" + year + "/tc123tc123)", "(NSLF: " + iic + ")");
        Files.write(Path.of("target", "sample-ticket.pdf"), pdf.body());

        // The staff panel's HTTP client sends "Accept: application/json" by default: still the PDF, never a 500.
        for (String accept : List.of("application/json", "application/pdf, application/json;q=0.9, */*;q=0.8")) {
            ApiClient.Binary asked = api.binary("GET", "/api/v1/reservations/" + id + "/ticket.pdf", null,
                    adminToken, accept);
            assertThat(asked.status()).isEqualTo(200);
            assertThat(asked.contentType()).startsWith("application/pdf");
        }

    }

    @Test
    void customerDownloadsTheTicketWithReferenceAndPhone() {
        UUID id = confirmedBooking(1);
        String number = api.get("/api/v1/reservations/" + id, adminToken).data().get("reservationNumber").asText();
        Map<String, String> body = Map.of("reservationNumber", number, "phone", "00355 69 123 4567");

        assertThat(api.binary("POST", "/api/v1/public/reservations/ticket", body, null).status()).isEqualTo(422);
        pay(id, "CASH");
        ApiClient.Binary pdf = api.binary("POST", "/api/v1/public/reservations/ticket", body, null);
        assertThat(pdf.status()).isEqualTo(200);
        assertThat(new String(pdf.body(), 0, 8, java.nio.charset.StandardCharsets.ISO_8859_1)).isEqualTo("%PDF-1.4");

        ApiClient.Binary wrongPhone = api.binary("POST", "/api/v1/public/reservations/ticket",
                Map.of("reservationNumber", number, "phone", "+355690000000"), null);
        assertThat(wrongPhone.status()).isEqualTo(404);
    }

    @Test
    void onlyConfirmedReservationsArePaidAndOnlyByStaffOfTheStore() {
        ApiClient.Response hold = api.post("/api/v1/public/reservations", Map.of("journeyId", scenario.journey().id(),
                "passengers", List.of(Map.of("firstName", "Ana", "lastName", "Hoxha")),
                "contactName", "Ana Hoxha", "contactPhone", PHONE), null);
        UUID holdId = findId(hold.data().get("reservationNumber").asText());
        assertThat(pay(holdId, "CASH").errorCode()).isEqualTo("RESERVATION_NOT_PAYABLE");

        UUID id = confirmedBooking(1);
        UserResponse otherManager = testData.user(RoleName.STORE_MANAGER, testData.store().id());
        String otherToken = api.login(otherManager.username(), TestData.PASSWORD);
        ApiClient.Response forbidden = api.post("/api/v1/reservations/" + id + "/payment",
                Map.of("method", "CASH"), otherToken);
        assertThat(forbidden.status()).isEqualTo(403);

        UserResponse customer = testData.user(RoleName.USER);
        String customerToken = api.login(customer.username(), TestData.PASSWORD);
        assertThat(api.post("/api/v1/reservations/" + id + "/payment", Map.of("method", "CASH"), customerToken)
                .status()).isEqualTo(403);
    }

    // ------------------------------------------------------------------ helpers

    private UUID confirmedBooking(int passengers) {
        List<Map<String, String>> people = new java.util.ArrayList<>();
        for (int i = 0; i < passengers; i++) {
            people.add(Map.of("firstName", "Passenger" + i, "lastName", "Hoxha"));
        }
        ApiClient.Response hold = api.post("/api/v1/public/reservations", Map.of("journeyId", scenario.journey().id(),
                "passengers", people, "contactName", "Arta Hoxha", "contactPhone", PHONE), null);
        assertThat(hold.status()).isEqualTo(201);
        UUID id = findId(hold.data().get("reservationNumber").asText());
        assertThat(api.post("/api/v1/reservations/" + id + "/confirm", null, adminToken).status()).isEqualTo(200);
        return id;
    }

    private UUID findId(String reservationNumber) {
        return UUID.fromString(api.get("/api/v1/reservations?reservationNumber=" + reservationNumber, adminToken)
                .data().at("/items/0/id").asText());
    }

    private ApiClient.Response pay(UUID id, String method) {
        return api.post("/api/v1/reservations/" + id + "/payment", Map.of("method", method), adminToken);
    }

    private static String receiptPath(UUID id) {
        return "/api/v1/reservations/" + id + "/receipt";
    }

    private static Certificate publicCertificate() throws Exception {
        KeyStore store = KeyStore.getInstance("PKCS12");
        try (InputStream in = Files.newInputStream(certificate)) {
            store.load(in, PASSWORD.toCharArray());
        }
        return store.getCertificate("fiscal");
    }
}
