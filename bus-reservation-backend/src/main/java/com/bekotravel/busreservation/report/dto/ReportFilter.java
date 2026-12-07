package com.bekotravel.busreservation.report.dto;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Common report filters. Dates are inclusive and interpreted in the business time zone.
 * {@code status} is a reservation status for reservation reports and a journey status for journey reports.
 */
public record ReportFilter(LocalDate from, LocalDate to, UUID storeId, UUID routeId, UUID journeyId, String status) {
}
