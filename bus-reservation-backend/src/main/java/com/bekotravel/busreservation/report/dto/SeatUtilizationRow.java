package com.bekotravel.busreservation.report.dto;

import java.util.UUID;

/** Aggregated per route over non-cancelled journeys departing in the period. */
public record SeatUtilizationRow(UUID routeId, String routeCode, String routeName, long journeys,
                                 long capacity, long seatsSold, double utilizationPercent) {
}
