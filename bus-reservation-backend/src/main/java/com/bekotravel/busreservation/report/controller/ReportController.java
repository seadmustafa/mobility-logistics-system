package com.bekotravel.busreservation.report.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.common.util.PageableFactory;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.report.dto.JourneyReportRow;
import com.bekotravel.busreservation.report.dto.ReportFilter;
import com.bekotravel.busreservation.report.dto.ReservationReportResponse;
import com.bekotravel.busreservation.report.dto.SeatUtilizationRow;
import com.bekotravel.busreservation.report.dto.StoreReportRow;
import com.bekotravel.busreservation.report.service.ReportService;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Tag(name = "Reports", description = "reservations / journeys / seat-utilization: ADMIN. store: STORE_MANAGER (own "
        + "stores) / ADMIN. Dates are inclusive, in the business time zone.")
@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;
    private final CurrentUserProvider currentUser;
    private final PageableFactory pageableFactory;

    public ReportController(ReportService reportService, CurrentUserProvider currentUser,
                            PageableFactory pageableFactory) {
        this.reportService = reportService;
        this.currentUser = currentUser;
        this.pageableFactory = pageableFactory;
    }

    @Operation(summary = "Reservations created in the period, by status and currency")
    @GetMapping("/reservations")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('REPORT_VIEW')")
    public ApiResponse<ReservationReportResponse> reservations(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID storeId,
            @RequestParam(required = false) UUID routeId,
            @RequestParam(required = false) UUID journeyId,
            @RequestParam(required = false) ReservationStatus status) {
        return ApiResponse.ok(reportService.reservations(
                new ReportFilter(from, to, storeId, routeId, journeyId, status == null ? null : status.name())));
    }

    @Operation(summary = "Per-journey sales and load factor for journeys departing in the period")
    @GetMapping("/journeys")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('REPORT_VIEW')")
    public ApiResponse<PageResponse<JourneyReportRow>> journeys(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID storeId,
            @RequestParam(required = false) UUID routeId,
            @RequestParam(required = false) UUID journeyId,
            @RequestParam(required = false) JourneyStatus status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(reportService.journeys(
                new ReportFilter(from, to, storeId, routeId, journeyId, status == null ? null : status.name()),
                pageableFactory.create(page, size, null, Map.of(), Sort.unsorted())));
    }

    @Operation(summary = "Seat utilization per route")
    @GetMapping("/seat-utilization")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('REPORT_VIEW')")
    public ApiResponse<List<SeatUtilizationRow>> seatUtilization(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID storeId,
            @RequestParam(required = false) UUID routeId) {
        return ApiResponse.ok(reportService.seatUtilization(
                new ReportFilter(from, to, storeId, routeId, null, null)));
    }

    @Operation(summary = "Operational summary per store in the caller's scope")
    @GetMapping("/store")
    @PreAuthorize("hasAnyRole('ADMIN', 'STORE_MANAGER') and hasAuthority('REPORT_VIEW')")
    public ApiResponse<List<StoreReportRow>> store(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID storeId,
            @RequestParam(required = false) UUID routeId) {
        return ApiResponse.ok(reportService.stores(currentUser.require(),
                new ReportFilter(from, to, storeId, routeId, null, null)));
    }
}
