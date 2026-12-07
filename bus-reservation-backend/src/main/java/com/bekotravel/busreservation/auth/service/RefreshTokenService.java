package com.bekotravel.busreservation.auth.service;

import com.bekotravel.busreservation.auth.entity.RefreshToken;
import com.bekotravel.busreservation.auth.repository.RefreshTokenRepository;
import com.bekotravel.busreservation.common.config.AppProperties;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

/** Opaque, rotating refresh tokens. */
@Service
public class RefreshTokenService {

    private static final int TOKEN_BYTES = 32;

    private final RefreshTokenRepository repository;
    private final AppProperties.Jwt config;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository repository, AppProperties properties, Clock clock) {
        this.repository = repository;
        this.config = properties.security().jwt();
        this.clock = clock;
    }

    /** @return the raw token, which is only ever returned to the client once. */
    @Transactional
    public String issue(UUID userId) {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant now = Instant.now(clock);
        RefreshToken token = new RefreshToken();
        token.setUserId(userId);
        token.setTokenHash(hash(raw));
        token.setCreatedAt(now);
        token.setExpiresAt(now.plus(config.refreshTokenTtl()));
        repository.save(token);
        return raw;
    }

    @Transactional
    public Optional<RefreshToken> findForUpdate(String rawToken) {
        return repository.findByTokenHashForUpdate(hash(rawToken));
    }

    @Transactional
    public void revoke(RefreshToken token) {
        token.setRevokedAt(Instant.now(clock));
    }

    @Transactional
    public void revokeAll(UUID userId) {
        repository.revokeAllForUser(userId, Instant.now(clock));
    }

    static String hash(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
