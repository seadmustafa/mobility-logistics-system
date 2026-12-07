package com.bekotravel.busreservation.report.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Reservation volume by status/currency for reservations CREATED in the period. */
public record ReservationReportResponse(LocalDate from, LocalDate to, long totalReservations, long totalSeats,
                                        List<StatusRow> byStatus, List<CurrencyAmount> revenue) {

    public record StatusRow(String status, String currency, long reservations, long seats, BigDecimal amount) {
    }

    /** Revenue excludes cancelled reservations. */
    public record CurrencyAmount(String currency, BigDecimal amount) {
    }
}
