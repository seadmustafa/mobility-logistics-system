package com.bekotravel.busreservation.reservation.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * A reservation's boarding or drop-off stop, with the coach's times there for this departure (arrival is null
 * at the first stop, departure at the last).
 */
public record StopInfo(UUID id, String stopName, String city, String country, int sequenceNumber,
                       Instant arrivalTime, Instant departureTime) {
}
