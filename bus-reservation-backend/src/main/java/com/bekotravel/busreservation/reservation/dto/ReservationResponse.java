package com.bekotravel.busreservation.reservation.dto;

import com.bekotravel.busreservation.reservation.entity.ReservationSource;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ReservationResponse(UUID id, String reservationNumber, ReservationStatus status,
                                  ReservationSource source, UUID userId, UUID createdBy,
                                  ReservationJourneyInfo journey, List<PassengerResponse> passengers,
                                  BigDecimal totalAmount, String currency, String ticketNumber,
                                  ContactInfo contact, StopInfo boardingStop, StopInfo dropOffStop,
                                  Instant expiresAt, Instant confirmedAt, Instant createdAt, Instant cancelledAt) {
}
