package com.bekotravel.busreservation.route.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * A stop of a route. {@code fare}: price of a ticket between Albania and this stop (either direction), in the
 * journey's currency; leave it empty for Albanian stops.
 */
public record RouteStopRequest(
        @NotBlank @Size(max = 150) String stopName,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Pattern(regexp = "^[A-Z]{2}$", message = "must be an ISO 3166-1 alpha-2 code") String country,
        @NotNull @Min(1) @Max(100) Integer sequenceNumber,
        @Min(0) @Max(10080) Integer arrivalOffsetMinutes,
        @Min(0) @Max(10080) Integer departureOffsetMinutes,
        @DecimalMin("0.00") @DecimalMax("99999999.99") @Digits(integer = 8, fraction = 2) BigDecimal fare) {

    /** A stop without a fare of its own. */
    public RouteStopRequest(String stopName, String city, String country, Integer sequenceNumber,
                            Integer arrivalOffsetMinutes, Integer departureOffsetMinutes) {
        this(stopName, city, country, sequenceNumber, arrivalOffsetMinutes, departureOffsetMinutes, null);
    }
}
