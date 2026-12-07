package com.bekotravel.busreservation.report.dto;

import java.util.List;
import java.util.UUID;

/** Operational summary per store for journeys departing in the period. */
public record StoreReportRow(UUID storeId, String storeCode, String storeName, long journeys,
                             long reservations, long cancelledReservations, long seatsSold, long checkIns,
                             List<ReservationReportResponse.CurrencyAmount> revenue) {
}
