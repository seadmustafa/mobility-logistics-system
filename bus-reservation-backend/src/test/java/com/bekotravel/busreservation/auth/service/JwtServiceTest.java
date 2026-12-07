package com.bekotravel.busreservation.auth.service;

import com.bekotravel.busreservation.auth.security.JwtService;
import com.bekotravel.busreservation.support.TestProperties;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private final Instant now = Instant.parse("2026-10-01T10:00:00Z");

    @Test
    void issuedTokensVerify() {
        JwtService jwt = new JwtService(TestProperties.defaults(), Clock.fixed(now, ZoneOffset.UTC));
        UUID userId = UUID.randomUUID();
        assertThat(jwt.verifyAccessToken(jwt.issueAccessToken(userId, "john"))).isEqualTo(userId);
        assertThat(jwt.accessTokenTtlSeconds()).isEqualTo(900);
    }

    @Test
    void expiredTokensAreReportedAsExpired() {
        String token = new JwtService(TestProperties.defaults(), Clock.fixed(now, ZoneOffset.UTC))
                .issueAccessToken(UUID.randomUUID(), "john");
        JwtService later = new JwtService(TestProperties.defaults(),
                Clock.fixed(now.plus(Duration.ofHours(1)), ZoneOffset.UTC));
        assertThatThrownBy(() -> later.verifyAccessToken(token))
                .isInstanceOf(JwtService.TokenValidationException.class)
                .matches(e -> ((JwtService.TokenValidationException) e).isExpired());
    }

    @Test
    void tamperedTokensAreInvalid() {
        JwtService jwt = new JwtService(TestProperties.defaults(), Clock.fixed(now, ZoneOffset.UTC));
        String token = jwt.issueAccessToken(UUID.randomUUID(), "john");
        String tampered = token.substring(0, token.length() - 3) + "abc";
        assertThatThrownBy(() -> jwt.verifyAccessToken(tampered))
                .isInstanceOf(JwtService.TokenValidationException.class)
                .matches(e -> !((JwtService.TokenValidationException) e).isExpired());
    }
}
