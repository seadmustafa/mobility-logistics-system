package com.bekotravel.busreservation.reservation.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.common.util.PageableFactory;
import com.bekotravel.busreservation.reservation.dto.CreateReservationRequest;
import com.bekotravel.busreservation.reservation.dto.ExtendHoldRequest;
import com.bekotravel.busreservation.reservation.dto.ReservationFilter;
import com.bekotravel.busreservation.reservation.dto.ReservationResponse;
import com.bekotravel.busreservation.reservation.dto.ReservationSummaryResponse;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.service.ReservationHoldService;
import com.bekotravel.busreservation.reservation.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@Tag(name = "Reservations", description = "Create: USER / STORE_MANAGER (own stores) / ADMIN. "
        + "Read/cancel: OWNER / STORE_MANAGER (own stores) / ADMIN. "
        + "Confirm/extend website holds: STORE_MANAGER (own stores) / ADMIN.")
@RestController
@RequestMapping("/api/v1/reservations")
public class ReservationController {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "createdAt", "createdAt", "departureTime", "journey.departureTime", "totalAmount", "totalAmount",
            "reservationNumber", "reservationNumber", "status", "status");

    private final ReservationService reservationService;
    private final ReservationHoldService holdService;
    private final CurrentUserProvider currentUser;
    private final PageableFactory pageableFactory;

    public ReservationController(ReservationService reservationService, ReservationHoldService holdService,
                                 CurrentUserProvider currentUser, PageableFactory pageableFactory) {
        this.reservationService = reservationService;
        this.holdService = holdService;
        this.currentUser = currentUser;
        this.pageableFactory = pageableFactory;
    }

    @Operation(summary = "Create a reservation",
            description = "passengers[i] sits on seatIds[i]. 409 SEAT_ALREADY_RESERVED when a seat was taken "
                    + "concurrently; 422 for business rule violations (JOURNEY_NOT_BOOKABLE, SEAT_BLOCKED, ...).")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('RESERVATION_CREATE')")
    public ApiResponse<ReservationResponse> create(@Valid @RequestBody CreateReservationRequest request) {
        return ApiResponse.ok(reservationService.create(currentUser.require(), request));
    }

    @Operation(summary = "Reservation history scoped by role")
    @GetMapping
    @PreAuthorize("hasAnyAuthority('RESERVATION_VIEW_SELF', 'RESERVATION_VIEW')")
    public ApiResponse<PageResponse<ReservationSummaryResponse>> list(
            @RequestParam(required = false) ReservationStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) UUID journeyId,
            @RequestParam(required = false) UUID storeId,
            @RequestParam(required = false) String reservationNumber,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        return ApiResponse.ok(reservationService.list(currentUser.require(),
                new ReservationFilter(status, date, journeyId, storeId, reservationNumber),
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('RESERVATION_VIEW_SELF', 'RESERVATION_VIEW')")
    public ApiResponse<ReservationResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(reservationService.get(currentUser.require(), id));
    }

    @Operation(summary = "Cancel a reservation (releases seats, cancels the ticket)")
    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyAuthority('RESERVATION_CANCEL_SELF', 'RESERVATION_CANCEL')")
    public ApiResponse<ReservationResponse> cancel(@PathVariable UUID id) {
        return ApiResponse.ok(reservationService.cancel(currentUser.require(), id));
    }

    @Operation(summary = "Confirm a website hold (PENDING -> CONFIRMED, issues the ticket)",
            description = "422 RESERVATION_NOT_PENDING when it is not a pending hold, "
                    + "422 RESERVATION_HOLD_EXPIRED when the hold already expired and its seats were released.")
    @PostMapping("/{id}/confirm")
    @PreAuthorize("hasAuthority('RESERVATION_CONFIRM')")
    public ApiResponse<ReservationResponse> confirm(@PathVariable UUID id) {
        return ApiResponse.ok(holdService.confirm(currentUser.require(), id));
    }

    @Operation(summary = "Extend a website hold",
            description = "New expiry = now + minutes (default: the configured hold duration), "
                    + "never past the booking cut-off.")
    @PostMapping("/{id}/extend-hold")
    @PreAuthorize("hasAuthority('RESERVATION_CONFIRM')")
    public ApiResponse<ReservationResponse> extendHold(@PathVariable UUID id,
                                                       @Valid @RequestBody(required = false) ExtendHoldRequest request) {
        return ApiResponse.ok(holdService.extendHold(currentUser.require(), id,
                request == null ? null : request.minutes()));
    }
}
