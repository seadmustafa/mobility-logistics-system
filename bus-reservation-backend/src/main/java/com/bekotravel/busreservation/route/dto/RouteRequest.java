package com.bekotravel.busreservation.route.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * @param code  required on create, immutable afterwards (ignored on update)
 * @param stops optional on create: initial ordered stops. Ignored on update (use the stop endpoints).
 */
public record RouteRequest(
        @Size(min = 2, max = 20) @Pattern(regexp = "^[A-Za-z0-9-]+$") String code,
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 100) String origin,
        @NotBlank @Size(max = 100) String destination,
        @Size(max = 50) List<@Valid RouteStopRequest> stops) {
}
