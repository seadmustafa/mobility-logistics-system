package com.bekotravel.busreservation.common.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;
import java.time.ZoneId;
import java.util.List;

/**
 * Strongly typed application configuration. Every secret is supplied through environment variables.
 */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @Valid @NotNull Security security,
        @Valid @NotNull Cors cors,
        @Valid @NotNull Booking booking,
        @Valid @NotNull Pagination pagination,
        @Valid @NotNull PublicApi publicApi,
        @Valid Seed seed
) {

    public record Security(@Valid @NotNull Jwt jwt,
                           @Valid @NotNull Login login,
                           @NotBlank String ticketSigningSecret) {
    }

    public record Jwt(@NotBlank String secret,
                      @NotBlank String issuer,
                      @NotNull Duration accessTokenTtl,
                      @NotNull Duration refreshTokenTtl) {
    }

    public record Login(@Min(1) int maxFailedAttempts, @NotNull Duration lockDuration) {
    }

    public record Cors(@NotEmpty List<String> allowedOrigins) {
    }

    public record Booking(@NotNull ZoneId businessTimezone,
                          @Min(1) int maxSeatsPerReservation,
                          @NotNull Duration bookingCutoff,
                          @NotNull Duration customerCancellationDeadline,
                          @NotNull Duration checkInOpensBeforeDeparture,
                          @NotNull Duration holdDuration,
                          @Min(1) int maxActiveHoldsPerPhone) {
    }

    /** Limits of the anonymous website endpoints, per client IP (single-instance, in-memory). */
    public record PublicApi(@Min(1) int reservationsPerIpPerHour,
                            @Min(1) int lookupsPerIpPerHour) {
    }

    public record Pagination(@Min(1) int defaultSize, @Min(1) int maxSize) {
    }

    public record Seed(boolean enabled, String password) {
    }
}
