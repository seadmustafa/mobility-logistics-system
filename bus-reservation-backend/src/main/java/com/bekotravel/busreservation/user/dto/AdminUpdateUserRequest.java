package com.bekotravel.busreservation.user.dto;

import com.bekotravel.busreservation.common.validation.SupportedLanguageCode;
import com.bekotravel.busreservation.user.entity.Theme;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;
import java.util.UUID;

/** {@code storeIds}: replaces store assignments (STORE_MANAGER only); null leaves them unchanged. */
public record AdminUpdateUserRequest(
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @NotBlank @SupportedLanguageCode String preferredLanguage,
        @NotNull Theme preferredTheme,
        Set<UUID> storeIds) {
}
