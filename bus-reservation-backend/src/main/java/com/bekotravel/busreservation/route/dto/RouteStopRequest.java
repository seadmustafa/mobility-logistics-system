package com.bekotravel.busreservation.route.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RouteStopRequest(
        @NotBlank @Size(max = 150) String stopName,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Pattern(regexp = "^[A-Z]{2}$", message = "must be an ISO 3166-1 alpha-2 code") String country,
        @NotNull @Min(1) @Max(100) Integer sequenceNumber,
        @Min(0) @Max(10080) Integer arrivalOffsetMinutes,
        @Min(0) @Max(10080) Integer departureOffsetMinutes) {
}
