package com.bekotravel.busreservation.journey.dto;

import com.bekotravel.busreservation.bus.entity.BusType;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record JourneySummaryResponse(UUID id, UUID routeId, String routeCode, String routeName, String origin,
                                     String destination, Instant departureTime, Instant arrivalTime,
                                     BigDecimal price, String currency, JourneyStatus status, BusType busType,
                                     UUID storeId, int availableSeats) {
}
