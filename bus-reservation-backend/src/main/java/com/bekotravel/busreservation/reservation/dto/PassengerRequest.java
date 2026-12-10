package com.bekotravel.busreservation.reservation.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * A passenger of a staff or customer booking.
 *
 * @param passportNumber  printed on the ticket (international travel); letters and digits
 * @param boardingStopId  this passenger's own boarding stop (null: the route's first stop)
 * @param dropOffStopId   this passenger's own drop-off stop (null: the route's last stop)
 * @param extraLuggageKg  kilos beyond the free allowance (1 suitcase up to 20 kg and 1 cabin bag), paid by
 *                        the kilo at the line's rate
 */
public record PassengerRequest(
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @Email @Size(max = 255) String email,
        @Pattern(regexp = "^\\+?[0-9 ()-]{6,30}$", message = "must be a valid phone number") String phone,
        @Past LocalDate dateOfBirth,
        @Pattern(regexp = "^[A-Za-z0-9 -]{4,30}$", message = "must be 4-30 letters or digits") String passportNumber,
        UUID boardingStopId,
        UUID dropOffStopId,
        @DecimalMin("0.0") @DecimalMax("500.0") @Digits(integer = 3, fraction = 1) BigDecimal extraLuggageKg) {

    /** A passenger with only the basic details (no passport, the route's ends, no extra luggage). */
    public PassengerRequest(String firstName, String lastName, String email, String phone, LocalDate dateOfBirth) {
        this(firstName, lastName, email, phone, dateOfBirth, null, null, null, null);
    }
}
