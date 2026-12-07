package com.bekotravel.busreservation.journey.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Times are ISO-8601 instants (e.g. 2026-10-15T06:00:00Z); they are stored in UTC. */
public record JourneyRequest(
        @NotNull UUID routeId,
        @NotNull UUID busId,
        @NotNull UUID storeId,
        @NotNull Instant departureTime,
        @NotNull Instant arrivalTime,
        @NotNull @DecimalMin("0.00") @DecimalMax("99999999.99") @Digits(integer = 8, fraction = 2) BigDecimal price,
        @NotNull @Pattern(regexp = "^[A-Z]{3}$", message = "must be an ISO 4217 code") String currency) {
}
