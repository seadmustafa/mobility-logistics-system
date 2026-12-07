package com.bekotravel.busreservation.reservation.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

/**
 * Anonymous website booking. Seats are assigned by the server. {@code contactPhone} must include the
 * country code (it is the WhatsApp number used to confirm and to look the booking up).
 */
public record PublicReservationRequest(
        @NotNull UUID journeyId,
        UUID boardingStopId,
        UUID dropOffStopId,
        @NotEmpty @Size(max = 10) List<@Valid @NotNull PublicPassengerRequest> passengers,
        @NotBlank @Size(max = 200) String contactName,
        @NotBlank @Size(max = 30) String contactPhone,
        @Email @Size(max = 255) String contactEmail,
        @Size(max = 500) String notes) {
}
