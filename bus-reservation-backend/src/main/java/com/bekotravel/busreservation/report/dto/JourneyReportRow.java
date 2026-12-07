package com.bekotravel.busreservation.report.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record JourneyReportRow(UUID journeyId, String routeCode, String storeCode, Instant departureTime,
                               String status, int capacity, int seatsSold, double utilizationPercent,
                               long reservations, BigDecimal revenue, String currency) {
}
