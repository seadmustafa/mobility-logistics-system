package com.bekotravel.busreservation.user.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.user.dto.ChangePasswordRequest;
import com.bekotravel.busreservation.user.dto.CurrentUserResponse;
import com.bekotravel.busreservation.user.dto.UpdateProfileRequest;
import com.bekotravel.busreservation.user.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Users - self service", description = "Own profile and preferences (any authenticated user)")
@RestController
@RequestMapping("/api/v1/users/me")
public class UserController {

    private final UserService userService;
    private final CurrentUserProvider currentUser;

    public UserController(UserService userService, CurrentUserProvider currentUser) {
        this.userService = userService;
        this.currentUser = currentUser;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('USER_VIEW_SELF')")
    public ApiResponse<CurrentUserResponse> me() {
        return ApiResponse.ok(userService.getCurrentUser(currentUser.require().id()));
    }

    @PutMapping
    @PreAuthorize("hasAuthority('USER_UPDATE_SELF')")
    public ApiResponse<CurrentUserResponse> update(@Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok(userService.updateProfile(currentUser.require().id(), request));
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('USER_UPDATE_SELF')")
    public void changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(currentUser.require().id(), request);
    }
}
