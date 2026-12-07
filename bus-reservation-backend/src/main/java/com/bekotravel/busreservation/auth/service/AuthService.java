package com.bekotravel.busreservation.auth.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.auth.dto.LoginRequest;
import com.bekotravel.busreservation.auth.dto.LogoutRequest;
import com.bekotravel.busreservation.auth.dto.TokenResponse;
import com.bekotravel.busreservation.auth.entity.RefreshToken;
import com.bekotravel.busreservation.auth.security.JwtService;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.InvalidCredentialsException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.user.entity.User;
import com.bekotravel.busreservation.user.entity.UserStatus;
import com.bekotravel.busreservation.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;

/**
 * Username/password authentication with brute-force protection.
 * <ul>
 *   <li>Unknown usernames and wrong passwords produce the same {@code INVALID_CREDENTIALS} response.</li>
 *   <li>A dummy BCrypt check runs for unknown users so response timing does not reveal existence.</li>
 *   <li>After N consecutive failures the account is temporarily locked.</li>
 * </ul>
 * Failure bookkeeping must be persisted even though an exception is thrown, hence {@code noRollbackFor}.
 */
@Slf4j
@Service
public class AuthService {

    private static final String BEARER = "Bearer";
    private static final String ENTITY = "USER";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final AuditService auditService;
    private final AppProperties.Login loginConfig;
    private final Clock clock;
    private final String dummyHash;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService,
                       RefreshTokenService refreshTokenService, AuditService auditService,
                       AppProperties properties, Clock clock) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.auditService = auditService;
        this.loginConfig = properties.security().login();
        this.clock = clock;
        this.dummyHash = passwordEncoder.encode("timing-equalisation-dummy-password");
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public TokenResponse login(LoginRequest request) {
        Instant now = Instant.now(clock);
        Optional<User> found = userRepository.findByUsernameWithRoles(request.username().trim());
        if (found.isEmpty()) {
            passwordEncoder.matches(request.password(), dummyHash);
            auditService.recordAs(null, AuditAction.LOGIN_FAILED, ENTITY, null, null,
                    Map.of("username", request.username(), "reason", "UNKNOWN_USER"));
            log.info("Failed login for unknown username");
            throw new InvalidCredentialsException();
        }

        User user = found.get();
        boolean passwordMatches = passwordEncoder.matches(request.password(), user.getPasswordHash());

        if (user.isTemporarilyLocked(now)) {
            auditService.recordAs(user.getId(), AuditAction.LOGIN_FAILED, ENTITY, user.getId(), null,
                    Map.of("reason", "TEMPORARILY_LOCKED"));
            // Only confirm the lock to someone who knows the password; otherwise stay generic.
            throw passwordMatches ? new BusinessException(ErrorCode.ACCOUNT_LOCKED) : new InvalidCredentialsException();
        }

        if (!passwordMatches) {
            registerFailure(user, now);
            throw new InvalidCredentialsException();
        }

        if (user.getStatus() != UserStatus.ACTIVE) {
            auditService.recordAs(user.getId(), AuditAction.LOGIN_FAILED, ENTITY, user.getId(), null,
                    Map.of("reason", "STATUS_" + user.getStatus()));
            throw new BusinessException(user.getStatus() == UserStatus.LOCKED
                    ? ErrorCode.ACCOUNT_LOCKED : ErrorCode.USER_INACTIVE);
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(now);
        auditService.recordAs(user.getId(), AuditAction.LOGIN_SUCCESS, ENTITY, user.getId(), null, null);
        log.info("User {} logged in", user.getId());
        return issueTokens(user);
    }

    private void registerFailure(User user, Instant now) {
        int attempts = user.getFailedLoginAttempts() + 1;
        Map<String, Object> details;
        if (attempts >= loginConfig.maxFailedAttempts()) {
            user.setLockedUntil(now.plus(loginConfig.lockDuration()));
            user.setFailedLoginAttempts(0);
            details = Map.of("reason", "BAD_PASSWORD", "lockedUntil", user.getLockedUntil().toString());
            log.warn("User {} temporarily locked after {} failed attempts", user.getId(), attempts);
        } else {
            user.setFailedLoginAttempts(attempts);
            details = Map.of("reason", "BAD_PASSWORD", "attempt", attempts);
        }
        auditService.recordAs(user.getId(), AuditAction.LOGIN_FAILED, ENTITY, user.getId(), null, details);
    }

    /** Rotates the refresh token. Re-use of an already revoked token revokes every session of that user. */
    @Transactional(noRollbackFor = BusinessException.class)
    public TokenResponse refresh(String rawRefreshToken) {
        Instant now = Instant.now(clock);
        RefreshToken token = refreshTokenService.findForUpdate(rawRefreshToken)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));
        if (token.getRevokedAt() != null) {
            refreshTokenService.revokeAll(token.getUserId());
            auditService.recordAs(token.getUserId(), AuditAction.TOKEN_REUSE_DETECTED, ENTITY,
                    token.getUserId(), null, null);
            log.warn("Refresh token re-use detected for user {}; all sessions revoked", token.getUserId());
            throw new BusinessException(ErrorCode.INVALID_TOKEN);
        }
        if (!token.isUsable(now)) {
            throw new BusinessException(ErrorCode.TOKEN_EXPIRED);
        }
        User user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));
        if (user.getStatus() != UserStatus.ACTIVE || user.isTemporarilyLocked(now)) {
            refreshTokenService.revoke(token);
            throw new BusinessException(ErrorCode.USER_INACTIVE);
        }
        refreshTokenService.revoke(token);
        return issueTokens(user);
    }

    @Transactional
    public void logout(AuthenticatedUser principal, LogoutRequest request) {
        boolean all = request == null || request.refreshToken() == null || Boolean.TRUE.equals(request.allSessions());
        if (all) {
            refreshTokenService.revokeAll(principal.id());
        } else {
            refreshTokenService.findForUpdate(request.refreshToken())
                    .filter(t -> t.getUserId().equals(principal.id()))
                    .ifPresent(refreshTokenService::revoke);
        }
        auditService.record(AuditAction.LOGOUT, ENTITY, principal.id(), Map.of("allSessions", all));
    }

    private TokenResponse issueTokens(User user) {
        String access = jwtService.issueAccessToken(user.getId(), user.getUsername());
        String refresh = refreshTokenService.issue(user.getId());
        return new TokenResponse(access, refresh, BEARER, jwtService.accessTokenTtlSeconds());
    }
}
