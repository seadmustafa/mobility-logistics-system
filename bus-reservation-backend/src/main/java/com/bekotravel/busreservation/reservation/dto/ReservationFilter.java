package com.bekotravel.busreservation.reservation.dto;

import com.bekotravel.busreservation.reservation.entity.ReservationStatus;

import java.time.LocalDate;
import java.util.UUID;

/**
 * @param date travel (departure) date in the business time zone
 */
public record ReservationFilter(ReservationStatus status, LocalDate date, UUID journeyId, UUID storeId,
                                String reservationNumber) {
}
