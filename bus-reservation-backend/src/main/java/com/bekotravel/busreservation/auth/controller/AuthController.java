package com.bekotravel.busreservation.auth.controller;

import com.bekotravel.busreservation.auth.dto.LoginRequest;
import com.bekotravel.busreservation.auth.dto.LogoutRequest;
import com.bekotravel.busreservation.auth.dto.RefreshTokenRequest;
import com.bekotravel.busreservation.auth.dto.RegisterRequest;
import com.bekotravel.busreservation.auth.dto.TokenResponse;
import com.bekotravel.busreservation.auth.service.AuthService;
import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.user.dto.CurrentUserResponse;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.bekotravel.busreservation.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Authentication")
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;
    private final CurrentUserProvider currentUser;

    public AuthController(AuthService authService, UserService userService, CurrentUserProvider currentUser) {
        this.authService = authService;
        this.userService = userService;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Log in with username/password (PUBLIC)",
            description = "Errors: INVALID_CREDENTIALS (401), USER_INACTIVE (403), ACCOUNT_LOCKED (423)")
    @SecurityRequirements
    @PostMapping("/login")
    public ApiResponse<TokenResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok(authService.login(request));
    }

    @Operation(summary = "Rotate a refresh token (PUBLIC)")
    @SecurityRequirements
    @PostMapping("/refresh")
    public ApiResponse<TokenResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ApiResponse.ok(authService.refresh(request.refreshToken()));
    }

    @Operation(summary = "Self-register a customer account with role USER (PUBLIC)")
    @SecurityRequirements
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ApiResponse.ok(userService.register(request));
    }

    @Operation(summary = "Revoke the given refresh token, or all sessions when none/allSessions=true is given")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody(required = false) LogoutRequest request) {
        authService.logout(currentUser.require(), request);
    }

    @Operation(summary = "Current user with roles, permissions and assigned stores")
    @GetMapping("/me")
    public ApiResponse<CurrentUserResponse> me() {
        return ApiResponse.ok(userService.getCurrentUser(currentUser.require().id()));
    }
}
