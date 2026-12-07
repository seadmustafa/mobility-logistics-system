package com.bekotravel.busreservation.reservation.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.web.PublicRateLimiter;
import com.bekotravel.busreservation.common.web.RequestMetadata;
import com.bekotravel.busreservation.reservation.dto.PublicLookupRequest;
import com.bekotravel.busreservation.reservation.dto.PublicReservationRequest;
import com.bekotravel.busreservation.reservation.dto.PublicReservationResponse;
import com.bekotravel.busreservation.reservation.service.PublicBookingService;
import com.bekotravel.busreservation.payment.controller.PaymentController;
import com.bekotravel.busreservation.ticket.service.TicketDocumentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Public bookings", description = "Website bookings without an account. Seats are held until "
        + "staff confirm the booking (after the customer confirms on WhatsApp) or the hold expires.")
@RestController
@RequestMapping("/api/v1/public/reservations")
public class PublicReservationController {

    private final PublicBookingService bookingService;
    private final PublicRateLimiter rateLimiter;
    private final TicketDocumentService documentService;

    public PublicReservationController(PublicBookingService bookingService, PublicRateLimiter rateLimiter,
                                       TicketDocumentService documentService) {
        this.bookingService = bookingService;
        this.rateLimiter = rateLimiter;
        this.documentService = documentService;
    }

    @Operation(summary = "Book seats (creates a PENDING hold)",
            description = "Seats are assigned automatically. 409 NOT_ENOUGH_SEATS, 422 JOURNEY_NOT_BOOKABLE / "
                    + "TOO_MANY_ACTIVE_HOLDS / INVALID_STOP_SELECTION, 429 TOO_MANY_REQUESTS.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<PublicReservationResponse> create(@Valid @RequestBody PublicReservationRequest request) {
        rateLimiter.acquire(PublicRateLimiter.Bucket.RESERVATION, RequestMetadata.clientIp());
        return ApiResponse.ok(bookingService.createHold(request));
    }

    @Operation(summary = "Look up a booking by reservation number and the phone number used to book",
            description = "POST so the phone number stays out of URLs and access logs. "
                    + "404 RESERVATION_NOT_FOUND when the number is unknown or the phone does not match.")
    @PostMapping("/lookup")
    public ApiResponse<PublicReservationResponse> lookup(@Valid @RequestBody PublicLookupRequest request) {
        rateLimiter.acquire(PublicRateLimiter.Bucket.LOOKUP, RequestMetadata.clientIp());
        return ApiResponse.ok(bookingService.lookup(request.reservationNumber(), request.phone()));
    }

    @Operation(summary = "Download the ticket (PDF) of a paid booking",
            description = "Same reference + phone check as the lookup. 422 TICKET_NOT_PAID until the office "
                    + "records the payment.")
    @PostMapping(value = "/ticket", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> ticket(@Valid @RequestBody PublicLookupRequest request) {
        rateLimiter.acquire(PublicRateLimiter.Bucket.LOOKUP, RequestMetadata.clientIp());
        return PaymentController.pdf(documentService.forCustomer(request.reservationNumber(), request.phone()));
    }
}
