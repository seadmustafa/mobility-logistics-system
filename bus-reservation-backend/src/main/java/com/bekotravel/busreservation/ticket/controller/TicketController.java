package com.bekotravel.busreservation.ticket.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.ticket.dto.TicketResponse;
import com.bekotravel.busreservation.ticket.service.TicketService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@Tag(name = "Tickets", description = "OWNER / STORE_MANAGER (own stores) / ADMIN")
@RestController
public class TicketController {

    private final TicketService ticketService;
    private final CurrentUserProvider currentUser;

    public TicketController(TicketService ticketService, CurrentUserProvider currentUser) {
        this.ticketService = ticketService;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Ticket of a reservation, including the signed QR payload")
    @GetMapping("/api/v1/reservations/{reservationId}/ticket")
    @PreAuthorize("hasAnyAuthority('RESERVATION_VIEW_SELF', 'RESERVATION_VIEW')")
    public ApiResponse<TicketResponse> get(@PathVariable UUID reservationId) {
        return ApiResponse.ok(ticketService.getForReservation(currentUser.require(), reservationId));
    }
}
