package com.bekotravel.busreservation.checkin.controller;

import com.bekotravel.busreservation.checkin.dto.CheckInRequest;
import com.bekotravel.busreservation.checkin.dto.CheckInResponse;
import com.bekotravel.busreservation.checkin.service.CheckInService;
import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Check-in", description = "STORE_MANAGER (own stores) / ADMIN")
@RestController
@RequestMapping("/api/v1/checkins")
public class CheckInController {

    private final CheckInService checkInService;
    private final CurrentUserProvider currentUser;

    public CheckInController(CheckInService checkInService, CurrentUserProvider currentUser) {
        this.checkInService = checkInService;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Check in a ticket by number or scanned QR payload",
            description = "409 ALREADY_CHECKED_IN, 422 CHECKIN_NOT_ALLOWED / TICKET_NOT_ACTIVE")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('CHECKIN_EXECUTE')")
    public ApiResponse<CheckInResponse> checkIn(@Valid @RequestBody CheckInRequest request) {
        return ApiResponse.ok(checkInService.checkIn(currentUser.require(), request));
    }

    @GetMapping("/{ticketNumber}")
    @PreAuthorize("hasAuthority('CHECKIN_VIEW')")
    public ApiResponse<CheckInResponse> status(@PathVariable String ticketNumber) {
        return ApiResponse.ok(checkInService.status(currentUser.require(), ticketNumber));
    }
}
