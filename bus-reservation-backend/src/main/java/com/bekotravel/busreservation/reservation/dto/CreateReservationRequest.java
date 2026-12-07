package com.bekotravel.busreservation.reservation.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

/**
 * {@code passengers[i]} is seated on {@code seatIds[i]}.
 *
 * @param customerUserId staff only: book on behalf of a registered customer. Omit for walk-in customers.
 *                       Ignored/forbidden for USER callers, who always book for themselves.
 */
public record CreateReservationRequest(
        @NotNull UUID journeyId,
        @NotEmpty @Size(max = 10) List<@Valid @NotNull PassengerRequest> passengers,
        @NotEmpty @Size(max = 10) List<@NotNull UUID> seatIds,
        UUID customerUserId) {
}
