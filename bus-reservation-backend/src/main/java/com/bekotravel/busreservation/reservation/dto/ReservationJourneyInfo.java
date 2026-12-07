package com.bekotravel.busreservation.reservation.dto;

import com.bekotravel.busreservation.journey.entity.JourneyStatus;

import java.time.Instant;
import java.util.UUID;

public record ReservationJourneyInfo(UUID id, String routeCode, String routeName, String origin, String destination,
                                     Instant departureTime, Instant arrivalTime, JourneyStatus status,
                                     UUID storeId) {
}
