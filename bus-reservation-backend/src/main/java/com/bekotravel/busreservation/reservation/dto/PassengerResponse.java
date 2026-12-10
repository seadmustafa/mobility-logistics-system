package com.bekotravel.busreservation.reservation.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * A passenger with their seat, their own stops (null: the reservation's), their fare and extra luggage.
 */
public record PassengerResponse(UUID id, String firstName, String lastName, String email, String phone,
                                LocalDate dateOfBirth, UUID seatId, String seatNumber, String passportNumber,
                                StopInfo boardingStop, StopInfo dropOffStop, BigDecimal fare,
                                BigDecimal extraLuggageKg, BigDecimal luggageFee) {
}
