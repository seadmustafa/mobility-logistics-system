package com.bekotravel.busreservation.journey.dto;

import com.bekotravel.busreservation.journey.entity.JourneyStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Administrative view of a journey. */
public record JourneyResponse(UUID id, UUID routeId, String routeCode, UUID busId, String busRegistrationNumber,
                              UUID storeId, String storeCode, Instant departureTime, Instant arrivalTime,
                              BigDecimal price, String currency, JourneyStatus status, int availableSeats,
                              Instant createdAt, Instant updatedAt) {
}
