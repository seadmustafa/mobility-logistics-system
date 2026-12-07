package com.bekotravel.busreservation.journey.dto;

import com.bekotravel.busreservation.bus.entity.BusType;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record JourneyDetailsResponse(UUID id, JourneyStatus status, Instant departureTime, Instant arrivalTime,
                                     BigDecimal price, String currency, RouteInfo route, BusInfo bus,
                                     StoreInfo store, int totalSeats, int availableSeats) {

    public record RouteInfo(UUID id, String code, String name, String origin, String destination,
                            List<StopInfo> stops) {
    }

    /**
     * Absolute times computed from the journey departure and the stop offsets. {@code id} is what a website
     * booking sends as boarding / drop-off stop. {@code fare}: price between Albania and this stop (null in Albania).
     */
    public record StopInfo(UUID id, String stopName, String city, String country, int sequenceNumber,
                           Instant arrivalTime, Instant departureTime, BigDecimal fare) {
    }

    public record BusInfo(UUID id, String name, BusType type, int capacity) {
    }

    public record StoreInfo(UUID id, String code, String name, String city) {
    }
}
