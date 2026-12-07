package com.bekotravel.busreservation.user.dto;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.common.validation.SupportedLanguageCode;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Set;
import java.util.UUID;

/** Admin user creation. {@code storeIds} is only valid for STORE_MANAGER. */
public record CreateUserRequest(
        @NotBlank @Size(min = 3, max = 50) @Pattern(regexp = "^[A-Za-z0-9._-]+$") String username,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 8, max = 128) String password,
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @NotNull RoleName role,
        Set<UUID> storeIds,
        @SupportedLanguageCode String preferredLanguage) {

    @Override
    public String toString() {
        return "CreateUserRequest[username=" + username + ", role=" + role + ", password=***]";
    }
}
