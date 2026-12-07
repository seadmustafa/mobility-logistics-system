package com.bekotravel.busreservation.reservation.dto;

import java.time.LocalDate;
import java.util.UUID;

public record PassengerResponse(UUID id, String firstName, String lastName, String email, String phone,
                                LocalDate dateOfBirth, UUID seatId, String seatNumber) {
}
