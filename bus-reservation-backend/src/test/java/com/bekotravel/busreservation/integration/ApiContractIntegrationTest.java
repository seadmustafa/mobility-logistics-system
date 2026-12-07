package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import com.bekotravel.busreservation.support.ApiClient;
import com.bekotravel.busreservation.support.TestData;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** HTTP status codes, response envelope, validation, authorization and preferences. */
class ApiContractIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    ApiClient api;
    String userToken;
    String adminToken;

    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        UserResponse user = testData.user(RoleName.USER);
        UserResponse admin = testData.user(RoleName.ADMIN);
        userToken = api.login(user.username(), TestData.PASSWORD);
        adminToken = api.login(admin.username(), TestData.PASSWORD);
    }

    @Test
    void usersCannotReachAdministrativeEndpoints() {
        assertThat(api.get("/api/v1/admin/users", userToken).errorCode()).isEqualTo("ACCESS_DENIED");
        assertThat(api.get("/api/v1/admin/audit-logs", userToken).status()).isEqualTo(403);
        assertThat(api.get("/api/v1/buses", userToken).status()).isEqualTo(403);
        assertThat(api.get("/api/v1/reports/reservations", userToken).status()).isEqualTo(403);
        assertThat(api.post("/api/v1/checkins", Map.of("ticketNumber", "TKT-1"), userToken).status()).isEqualTo(403);
        assertThat(api.get("/api/v1/journeys/managed", userToken).status()).isEqualTo(403);
        assertThat(api.get("/api/v1/journeys/managed", null).status()).isEqualTo(401);
    }

    @Test
    void validationErrorsUseTheStandardEnvelope() {
        ApiClient.Response response = api.post("/api/v1/stores",
                Map.of("code", "X1", "name", "", "city", "Tirana", "country", "albania", "timezone", "Mars/Base"),
                adminToken);
        assertThat(response.status()).isEqualTo(400);
        assertThat(response.body().get("success").asBoolean()).isFalse();
        assertThat(response.body().get("data").isNull()).isTrue();
        assertThat(response.errorCode()).isEqualTo("VALIDATION_FAILED");
        assertThat(response.body().at("/error/details").toString())
                .contains("\"name\"").contains("\"country\"").contains("\"timezone\"");
        assertThat(response.body().get("timestamp").asText()).isNotBlank();
    }

    @Test
    void malformedJsonAndBadIdentifiersAreClientErrors() {
        ApiClient.Response badId = api.get("/api/v1/journeys/not-a-uuid", null);
        assertThat(badId.status()).isEqualTo(400);
        assertThat(badId.errorCode()).isEqualTo("INVALID_PARAMETER");
        assertThat(api.get("/api/v1/journeys/00000000-0000-0000-0000-000000000001", null).errorCode())
                .isEqualTo("JOURNEY_NOT_FOUND");
    }

    @Test
    void unsafeSortFieldsAndOversizedPagesAreRejected() {
        assertThat(api.get("/api/v1/journeys?sort=password,asc", null).errorCode()).isEqualTo("INVALID_SORT_FIELD");
        assertThat(api.get("/api/v1/journeys?size=500", null).status()).isEqualTo(400);
        ApiClient.Response ok = api.get("/api/v1/journeys?sort=departureTime,desc&size=5", null);
        assertThat(ok.status()).isEqualTo(200);
        assertThat(ok.data().get("size").asInt()).isEqualTo(5);
        assertThat(ok.data().has("totalElements")).isTrue();
    }

    @Test
    void preferencesAreValidatedAgainstSupportedLanguages() {
        Map<String, Object> invalid = Map.of("firstName", "A", "lastName", "B", "email", "a@example.com",
                "preferredLanguage", "de", "preferredTheme", "DARK");
        assertThat(api.put("/api/v1/users/me", invalid, userToken).status()).isEqualTo(400);

        Map<String, Object> valid = Map.of("firstName", "A", "lastName", "B", "email", "a@example.com",
                "preferredLanguage", "sq", "preferredTheme", "DARK");
        ApiClient.Response updated = api.put("/api/v1/users/me", valid, userToken);
        assertThat(updated.status()).isEqualTo(200);
        assertThat(updated.data().get("preferredLanguage").asText()).isEqualTo("sq");
        assertThat(updated.data().get("preferredTheme").asText()).isEqualTo("DARK");
    }

    @Test
    void adminCannotDemoteThemselves() {
        String adminId = api.get("/api/v1/auth/me", adminToken).data().get("id").asText();
        ApiClient.Response response = api.patch("/api/v1/admin/users/" + adminId + "/role",
                Map.of("role", "USER"), adminToken);
        assertThat(response.status()).isEqualTo(403);
        assertThat(response.errorCode()).isEqualTo("CANNOT_MODIFY_OWN_ACCOUNT");
    }

    @Test
    void healthEndpointIsPublic() {
        ApiClient.Response r = api.send("GET", "/actuator/health", null, null, Map.of("X-Correlation-Id", "abc-123"));
        assertThat(r.status()).isEqualTo(200);
    }
}
