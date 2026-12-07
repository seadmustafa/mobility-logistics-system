package com.bekotravel.busreservation.store.dto;

import com.bekotravel.busreservation.common.validation.ValidTimeZone;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Create/update payload. {@code code} is required on create, immutable afterwards (ignored on update). */
public record StoreRequest(
        @Size(min = 2, max = 20) @Pattern(regexp = "^[A-Za-z0-9-]+$") String code,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 255) String address,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Pattern(regexp = "^[A-Z]{2}$", message = "must be an ISO 3166-1 alpha-2 code") String country,
        @NotBlank @ValidTimeZone String timezone) {
}
