package com.bekotravel.busreservation.reservation.dto;

import com.bekotravel.busreservation.reservation.entity.ReservationSource;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ReservationSummaryResponse(UUID id, String reservationNumber, ReservationStatus status,
                                         ReservationSource source, UUID userId, ReservationJourneyInfo journey,
                                         BigDecimal totalAmount, String currency, ContactInfo contact,
                                         StopInfo boardingStop, StopInfo dropOffStop, Instant expiresAt,
                                         Instant createdAt, Instant cancelledAt) {
}
