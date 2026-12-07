package com.bekotravel.busreservation.auth.service;

import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.auth.dto.LoginRequest;
import com.bekotravel.busreservation.auth.dto.TokenResponse;
import com.bekotravel.busreservation.auth.security.JwtService;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.InvalidCredentialsException;
import com.bekotravel.busreservation.support.Fixtures;
import com.bekotravel.busreservation.support.TestProperties;
import com.bekotravel.busreservation.user.entity.User;
import com.bekotravel.busreservation.user.entity.UserStatus;
import com.bekotravel.busreservation.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final PasswordEncoder ENCODER = new BCryptPasswordEncoder(4);

    @Mock
    UserRepository userRepository;
    @Mock
    RefreshTokenService refreshTokenService;
    @Mock
    AuditService auditService;

    private final Instant now = Instant.parse("2026-10-01T10:00:00Z");
    private AuthService authService;
    private User user;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(now, ZoneOffset.UTC);
        JwtService jwtService = new JwtService(TestProperties.defaults(), clock);
        authService = new AuthService(userRepository, ENCODER, jwtService, refreshTokenService, auditService,
                TestProperties.defaults(), clock);
        user = Fixtures.withId(new User(), UUID.randomUUID());
        user.setUsername("john");
        user.setPasswordHash(ENCODER.encode("correct-password"));
        user.setStatus(UserStatus.ACTIVE);
    }

    @Test
    void successfulLoginResetsFailuresAndIssuesTokens() {
        user.setFailedLoginAttempts(2);
        when(userRepository.findByUsernameWithRoles("john")).thenReturn(Optional.of(user));
        when(refreshTokenService.issue(user.getId())).thenReturn("refresh");

        TokenResponse tokens = authService.login(new LoginRequest("john", "correct-password"));

        assertThat(tokens.accessToken()).isNotBlank();
        assertThat(tokens.refreshToken()).isEqualTo("refresh");
        assertThat(user.getFailedLoginAttempts()).isZero();
        assertThat(user.getLastLoginAt()).isEqualTo(now);
    }

    @Test
    void unknownUserGetsGenericError() {
        when(userRepository.findByUsernameWithRoles(anyString())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> authService.login(new LoginRequest("ghost", "x-password")))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void repeatedFailuresLockTheAccountTemporarily() {
        when(userRepository.findByUsernameWithRoles("john")).thenReturn(Optional.of(user));
        for (int i = 0; i < 3; i++) {
            assertThatThrownBy(() -> authService.login(new LoginRequest("john", "wrong-password")))
                    .isInstanceOf(InvalidCredentialsException.class);
        }
        assertThat(user.getLockedUntil()).isAfter(now);

        assertThatThrownBy(() -> authService.login(new LoginRequest("john", "correct-password")))
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(ErrorCode.ACCOUNT_LOCKED);
        assertThatThrownBy(() -> authService.login(new LoginRequest("john", "wrong-password")))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void inactiveUsersCannotLogIn() {
        user.setStatus(UserStatus.INACTIVE);
        when(userRepository.findByUsernameWithRoles("john")).thenReturn(Optional.of(user));
        assertThatThrownBy(() -> authService.login(new LoginRequest("john", "correct-password")))
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(ErrorCode.USER_INACTIVE);
    }
}
