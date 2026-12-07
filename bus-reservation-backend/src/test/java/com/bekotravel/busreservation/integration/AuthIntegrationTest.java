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

class AuthIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper objectMapper;

    ApiClient api;
    UserResponse user;

    @BeforeEach
    void setUp() {
        api = new ApiClient(port, objectMapper);
        user = testData.user(RoleName.USER);
    }

    @Test
    void loginReturnsTokensAndMeNeverExposesPasswordHash() {
        ApiClient.Response login = api.post("/api/v1/auth/login",
                Map.of("username", user.username(), "password", TestData.PASSWORD), null);
        assertThat(login.status()).isEqualTo(200);
        assertThat(login.body().at("/success").asBoolean()).isTrue();
        assertThat(login.data().get("accessToken").asText()).isNotBlank();
        assertThat(login.data().get("refreshToken").asText()).isNotBlank();
        assertThat(login.data().get("expiresIn").asLong()).isEqualTo(900);

        ApiClient.Response me = api.get("/api/v1/auth/me", login.data().get("accessToken").asText());
        assertThat(me.status()).isEqualTo(200);
        assertThat(me.data().get("username").asText()).isEqualTo(user.username());
        assertThat(me.data().get("roles").toString()).contains("USER");
        assertThat(me.data().get("permissions").toString()).contains("RESERVATION_CREATE");
        assertThat(me.body().toString()).doesNotContain("password").doesNotContain("$2a$");

        Integer lastLogin = jdbcTemplate.queryForObject(
                "select count(*) from users where id = ? and last_login_at is not null", Integer.class, user.id());
        assertThat(lastLogin).isEqualTo(1);
    }

    @Test
    void wrongPasswordAndUnknownUserReturnTheSameGenericError() {
        ApiClient.Response wrong = api.post("/api/v1/auth/login",
                Map.of("username", user.username(), "password", "wrong-password"), null);
        ApiClient.Response unknown = api.post("/api/v1/auth/login",
                Map.of("username", "nobody-here", "password", "wrong-password"), null);
        assertThat(wrong.status()).isEqualTo(401);
        assertThat(unknown.status()).isEqualTo(401);
        assertThat(wrong.errorCode()).isEqualTo("INVALID_CREDENTIALS");
        assertThat(unknown.errorCode()).isEqualTo("INVALID_CREDENTIALS");
        assertThat(wrong.body().at("/error/message").asText()).isEqualTo(unknown.body().at("/error/message").asText());

        Integer failures = jdbcTemplate.queryForObject(
                "select count(*) from audit_logs where action = 'LOGIN_FAILED'", Integer.class);
        assertThat(failures).isEqualTo(2);
        String auditDump = jdbcTemplate.queryForList("select coalesce(new_value::text,'') from audit_logs",
                String.class).toString();
        assertThat(auditDump).doesNotContain("wrong-password");
    }

    @Test
    void accountIsTemporarilyLockedAfterRepeatedFailures() {
        for (int i = 0; i < 5; i++) {
            api.post("/api/v1/auth/login", Map.of("username", user.username(), "password", "bad-" + i), null);
        }
        ApiClient.Response correct = api.post("/api/v1/auth/login",
                Map.of("username", user.username(), "password", TestData.PASSWORD), null);
        assertThat(correct.status()).isEqualTo(423);
        assertThat(correct.errorCode()).isEqualTo("ACCOUNT_LOCKED");
    }

    @Test
    void refreshTokensRotateAndReuseRevokesAllSessions() {
        ApiClient.Response login = api.post("/api/v1/auth/login",
                Map.of("username", user.username(), "password", TestData.PASSWORD), null);
        String firstRefresh = login.data().get("refreshToken").asText();

        ApiClient.Response refreshed = api.post("/api/v1/auth/refresh", Map.of("refreshToken", firstRefresh), null);
        assertThat(refreshed.status()).isEqualTo(200);
        String secondRefresh = refreshed.data().get("refreshToken").asText();
        assertThat(secondRefresh).isNotEqualTo(firstRefresh);

        ApiClient.Response reuse = api.post("/api/v1/auth/refresh", Map.of("refreshToken", firstRefresh), null);
        assertThat(reuse.status()).isEqualTo(401);
        assertThat(reuse.errorCode()).isEqualTo("INVALID_TOKEN");

        // Re-use detection revoked the legitimate successor too.
        ApiClient.Response successor = api.post("/api/v1/auth/refresh", Map.of("refreshToken", secondRefresh), null);
        assertThat(successor.status()).isEqualTo(401);
    }

    @Test
    void logoutRevokesTheRefreshToken() {
        ApiClient.Response login = api.post("/api/v1/auth/login",
                Map.of("username", user.username(), "password", TestData.PASSWORD), null);
        String access = login.data().get("accessToken").asText();
        String refresh = login.data().get("refreshToken").asText();

        ApiClient.Response logout = api.post("/api/v1/auth/logout", Map.of("refreshToken", refresh), access);
        assertThat(logout.status()).isEqualTo(204);
        assertThat(api.post("/api/v1/auth/refresh", Map.of("refreshToken", refresh), null).status()).isEqualTo(401);
    }

    @Test
    void protectedEndpointsRequireAValidToken() {
        ApiClient.Response none = api.get("/api/v1/auth/me", null);
        assertThat(none.status()).isEqualTo(401);
        assertThat(none.errorCode()).isEqualTo("AUTHENTICATION_REQUIRED");

        ApiClient.Response garbage = api.get("/api/v1/auth/me", "not.a.jwt");
        assertThat(garbage.status()).isEqualTo(401);
        assertThat(garbage.errorCode()).isEqualTo("INVALID_TOKEN");
    }

    @Test
    void deactivatedUserIsRejectedImmediatelyEvenWithAValidToken() {
        String token = api.login(user.username(), TestData.PASSWORD);
        UserResponse admin = testData.user(RoleName.ADMIN);
        String adminToken = api.login(admin.username(), TestData.PASSWORD);

        ApiClient.Response deactivate = api.patch("/api/v1/admin/users/" + user.id() + "/status",
                Map.of("status", "INACTIVE"), adminToken);
        assertThat(deactivate.status()).isEqualTo(200);
        assertThat(api.get("/api/v1/auth/me", token).status()).isEqualTo(401);

        ApiClient.Response login = api.post("/api/v1/auth/login",
                Map.of("username", user.username(), "password", TestData.PASSWORD), null);
        assertThat(login.errorCode()).isEqualTo("USER_INACTIVE");
    }

    @Test
    void errorMessagesAreLocalizedButCodesAreStable() {
        ApiClient.Response italian = api.send("POST", "/api/v1/auth/login",
                Map.of("username", "nobody", "password", "whatever-123"), null, Map.of("Accept-Language", "it"));
        ApiClient.Response albanian = api.send("POST", "/api/v1/auth/login",
                Map.of("username", "nobody", "password", "whatever-123"), null, Map.of("Accept-Language", "sq"));
        assertThat(italian.errorCode()).isEqualTo("INVALID_CREDENTIALS");
        assertThat(italian.body().at("/error/message").asText()).isEqualTo("Nome utente o password non validi.");
        assertThat(albanian.body().at("/error/message").asText()).contains("fjalëkalimi");
    }

    @Test
    void selfRegistrationCreatesAUserAccount() {
        ApiClient.Response register = api.post("/api/v1/auth/register", Map.of(
                "username", "newcustomer", "email", "new@example.com", "password", "Str0ng-pass",
                "firstName", "New", "lastName", "Customer", "preferredLanguage", "fr"), null);
        assertThat(register.status()).isEqualTo(201);
        assertThat(register.data().get("roles").toString()).contains("USER");

        ApiClient.Response duplicate = api.post("/api/v1/auth/register", Map.of(
                "username", "NewCustomer", "email", "other@example.com", "password", "Str0ng-pass",
                "firstName", "New", "lastName", "Customer"), null);
        assertThat(duplicate.status()).isEqualTo(409);
        assertThat(duplicate.errorCode()).isEqualTo("USERNAME_ALREADY_EXISTS");
    }
}
