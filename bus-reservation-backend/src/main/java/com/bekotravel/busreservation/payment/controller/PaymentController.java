package com.bekotravel.busreservation.payment.controller;

import com.bekotravel.busreservation.common.exception.ReservationNotFoundException;
import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.payment.dto.PaymentRequest;
import com.bekotravel.busreservation.payment.dto.ReceiptResponse;
import com.bekotravel.busreservation.payment.dto.SaleRequest;
import com.bekotravel.busreservation.payment.dto.SaleResponse;
import com.bekotravel.busreservation.payment.service.TicketSaleService;
import com.bekotravel.busreservation.payment.service.PaymentService;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.validation.ReservationAccessPolicy;
import com.bekotravel.busreservation.ticket.service.TicketDocumentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@Tag(name = "Payments and tickets", description = "Payment taken on board or at the office, fiscal receipt and "
        + "the printable ticket (PDF)")
@RestController
public class PaymentController {

    private final PaymentService paymentService;
    private final TicketDocumentService documentService;
    private final ReservationRepository reservationRepository;
    private final ReservationAccessPolicy accessPolicy;
    private final CurrentUserProvider currentUser;
    private final TicketSaleService saleService;

    public PaymentController(PaymentService paymentService, TicketDocumentService documentService,
                             ReservationRepository reservationRepository, ReservationAccessPolicy accessPolicy,
                             CurrentUserProvider currentUser, TicketSaleService saleService) {
        this.saleService = saleService;
        this.paymentService = paymentService;
        this.documentService = documentService;
        this.reservationRepository = reservationRepository;
        this.accessPolicy = accessPolicy;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Record the payment of a confirmed reservation and issue its fiscal receipt",
            description = "STORE_MANAGER (own stores) / ADMIN. 409 PAYMENT_ALREADY_RECORDED, "
                    + "422 RESERVATION_NOT_PAYABLE (not confirmed).")
    @PostMapping("/api/v1/reservations/{reservationId}/payment")
    @PreAuthorize("hasAuthority('PAYMENT_RECORD')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ReceiptResponse> pay(@PathVariable UUID reservationId,
                                            @Valid @RequestBody PaymentRequest request) {
        return ApiResponse.ok(paymentService.recordPayment(currentUser.require(), reservationId, request.method()));
    }

    @Operation(summary = "Sell a ticket directly: create the booking, record the payment and issue the receipt",
            description = "STORE_MANAGER (own stores) / ADMIN. No separate reservation step; the ticket PDF is "
                    + "available right after. Each passenger may have their own boarding and drop-off stop.")
    @PostMapping("/api/v1/reservations/sale")
    @PreAuthorize("hasAuthority('RESERVATION_CREATE') and hasAuthority('PAYMENT_RECORD')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<SaleResponse> sell(@Valid @RequestBody SaleRequest request) {
        return ApiResponse.ok(saleService.sell(currentUser.require(), request));
    }

    @Operation(summary = "Fiscal receipt of a reservation (data null when not paid yet)")
    @GetMapping("/api/v1/reservations/{reservationId}/receipt")
    @PreAuthorize("hasAnyAuthority('RESERVATION_VIEW_SELF', 'RESERVATION_VIEW')")
    @Transactional(readOnly = true)
    public ApiResponse<ReceiptResponse> receipt(@PathVariable UUID reservationId) {
        Reservation reservation = reservationRepository.findWithDetailsById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        accessPolicy.assertCanView(currentUser.require(), reservation);
        return ApiResponse.ok(paymentService.find(reservationId).map(paymentService::toResponse).orElse(null));
    }

    @Operation(summary = "Printable ticket with the fiscal invoice (PDF)",
            description = "422 TICKET_NOT_PAID until the payment is recorded.")
    @GetMapping(value = "/api/v1/reservations/{reservationId}/ticket.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @PreAuthorize("hasAnyAuthority('RESERVATION_VIEW_SELF', 'RESERVATION_VIEW')")
    public ResponseEntity<byte[]> ticketPdf(@PathVariable UUID reservationId) {
        return pdf(documentService.forUser(currentUser.require(), reservationId));
    }

    public static ResponseEntity<byte[]> pdf(TicketDocumentService.TicketPdf document) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(document.fileName()).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(document.content());
    }
}
