package com.bekotravel.busreservation.user.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.common.util.PageableFactory;
import com.bekotravel.busreservation.user.dto.AdminUpdateUserRequest;
import com.bekotravel.busreservation.user.dto.CreateUserRequest;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.bekotravel.busreservation.user.dto.UserRoleRequest;
import com.bekotravel.busreservation.user.dto.UserStatusRequest;
import com.bekotravel.busreservation.user.entity.UserStatus;
import com.bekotravel.busreservation.user.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@Tag(name = "Admin - users", description = "ADMIN only (USER_MANAGE)")
@RestController
@RequestMapping("/api/v1/admin/users")
@PreAuthorize("hasAuthority('USER_MANAGE')")
public class AdminUserController {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "username", "username", "email", "email", "createdAt", "createdAt", "lastLoginAt", "lastLoginAt");

    private final UserService userService;
    private final CurrentUserProvider currentUser;
    private final PageableFactory pageableFactory;

    public AdminUserController(UserService userService, CurrentUserProvider currentUser,
                               PageableFactory pageableFactory) {
        this.userService = userService;
        this.currentUser = currentUser;
        this.pageableFactory = pageableFactory;
    }

    @GetMapping
    public ApiResponse<PageResponse<UserResponse>> list(@RequestParam(required = false) UserStatus status,
                                                        @RequestParam(required = false) RoleName role,
                                                        @RequestParam(required = false) String q,
                                                        @RequestParam(required = false) Integer page,
                                                        @RequestParam(required = false) Integer size,
                                                        @RequestParam(required = false) String sort) {
        return ApiResponse.ok(userService.list(status, role, q,
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by("username"))));
    }

    @GetMapping("/{id}")
    public ApiResponse<UserResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(userService.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserResponse> create(@Valid @RequestBody CreateUserRequest request) {
        return ApiResponse.ok(userService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<UserResponse> update(@PathVariable UUID id, @Valid @RequestBody AdminUpdateUserRequest request) {
        return ApiResponse.ok(userService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<UserResponse> changeStatus(@PathVariable UUID id,
                                                  @Valid @RequestBody UserStatusRequest request) {
        return ApiResponse.ok(userService.changeStatus(currentUser.require(), id, request.status()));
    }

    @PatchMapping("/{id}/role")
    public ApiResponse<UserResponse> changeRole(@PathVariable UUID id, @Valid @RequestBody UserRoleRequest request) {
        return ApiResponse.ok(userService.changeRole(currentUser.require(), id, request));
    }
}
