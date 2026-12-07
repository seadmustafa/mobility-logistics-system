package com.bekotravel.busreservation.auth.security;

import com.bekotravel.busreservation.common.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

/**
 * Issues and verifies short-lived HS256 access tokens. Tokens carry only the user id;
 * roles/permissions/status are always re-read from the database by {@link JwtAuthenticationFilter}.
 */
@Service
public class JwtService {

    private static final int MIN_SECRET_BYTES = 32;
    private static final String TOKEN_TYPE_CLAIM = "typ";
    private static final String ACCESS = "access";

    private final SecretKey key;
    private final AppProperties.Jwt config;
    private final Clock clock;

    public JwtService(AppProperties properties, Clock clock) {
        this.config = properties.security().jwt();
        byte[] secret = config.secret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET must be at least " + MIN_SECRET_BYTES + " bytes");
        }
        this.key = Keys.hmacShaKeyFor(secret);
        this.clock = clock;
    }

    public String issueAccessToken(UUID userId, String username) {
        Instant now = Instant.now(clock);
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .issuer(config.issuer())
                .subject(userId.toString())
                .claim("username", username)
                .claim(TOKEN_TYPE_CLAIM, ACCESS)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(config.accessTokenTtl())))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    public long accessTokenTtlSeconds() {
        return config.accessTokenTtl().toSeconds();
    }

    /**
     * Verifies signature, issuer, expiry and token type.
     *
     * @throws TokenValidationException with {@code expired=true} when the token is merely expired
     */
    public UUID verifyAccessToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer(config.issuer())
                    .clock(() -> Date.from(Instant.now(clock)))
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            if (!ACCESS.equals(claims.get(TOKEN_TYPE_CLAIM, String.class))) {
                throw new TokenValidationException(false);
            }
            return UUID.fromString(claims.getSubject());
        } catch (ExpiredJwtException e) {
            throw new TokenValidationException(true);
        } catch (JwtException | IllegalArgumentException e) {
            throw new TokenValidationException(false);
        }
    }

    public static class TokenValidationException extends RuntimeException {
        private final boolean expired;

        public TokenValidationException(boolean expired) {
            super(expired ? "token expired" : "token invalid");
            this.expired = expired;
        }

        public boolean isExpired() {
            return expired;
        }
    }
}
