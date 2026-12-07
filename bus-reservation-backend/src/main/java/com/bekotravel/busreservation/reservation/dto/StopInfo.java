package com.bekotravel.busreservation.reservation.dto;

import java.util.UUID;

public record StopInfo(UUID id, String stopName, String city, String country, int sequenceNumber) {
}
