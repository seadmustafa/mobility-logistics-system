package com.bekotravel.busreservation.auth.dto;

import com.bekotravel.busreservation.common.validation.SupportedLanguageCode;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Public self-registration; always creates a USER. */
public record RegisterRequest(
        @NotBlank @Size(min = 3, max = 50) @Pattern(regexp = "^[A-Za-z0-9._-]+$") String username,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 8, max = 128) String password,
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @SupportedLanguageCode String preferredLanguage) {

    @Override
    public String toString() {
        return "RegisterRequest[username=" + username + ", password=***]";
    }
}
