package com.bekotravel.busreservation.reservation.dto;

import com.bekotravel.busreservation.reservation.entity.ReservationStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * What the website shows about a booking. Deliberately smaller than {@link ReservationResponse}: no internal
 * ids of users, no email or phone echoed back beyond what the visitor typed.
 *
 * @param paid whether the payment is recorded; the ticket PDF can be downloaded then
 */
public record PublicReservationResponse(String reservationNumber, ReservationStatus status, Instant expiresAt,
                                        ReservationJourneyInfo journey, StopInfo boardingStop,
                                        StopInfo dropOffStop, List<Passenger> passengers, BigDecimal totalAmount,
                                        String currency, String contactName, String contactPhone,
                                        String ticketNumber, Instant createdAt, boolean paid) {

    public record Passenger(String firstName, String lastName, String seatNumber) {
    }
}
