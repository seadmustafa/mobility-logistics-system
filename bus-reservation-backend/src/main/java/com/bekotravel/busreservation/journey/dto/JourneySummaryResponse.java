package com.bekotravel.busreservation.journey.dto;

import com.bekotravel.busreservation.bus.entity.BusType;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * A departure in search results. {@code departureTime} / {@code arrivalTime} are at the route's first and
 * last stop; {@code boardingTime} / {@code dropOffTime} are at the searched origin / destination city (null
 * when that city was not part of the search). {@code price} is the fare between the searched cities (the
 * full-line fare when none were searched).
 */
public record JourneySummaryResponse(UUID id, UUID routeId, String routeCode, String routeName, String origin,
                                     String destination, Instant departureTime, Instant arrivalTime,
                                     BigDecimal price, String currency, JourneyStatus status, BusType busType,
                                     UUID storeId, int availableSeats, Instant boardingTime,
                                     Instant dropOffTime) {
}
