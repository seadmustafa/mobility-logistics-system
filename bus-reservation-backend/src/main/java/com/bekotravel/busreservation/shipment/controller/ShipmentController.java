package com.bekotravel.busreservation.shipment.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.payment.dto.PaymentRequest;
import com.bekotravel.busreservation.shipment.dto.ShipmentRequest;
import com.bekotravel.busreservation.shipment.dto.ShipmentResponse;
import com.bekotravel.busreservation.shipment.dto.ShipmentStatus;
import com.bekotravel.busreservation.shipment.dto.ShipmentStatusRequest;
import com.bekotravel.busreservation.shipment.service.ShipmentService;
import com.bekotravel.busreservation.ticket.service.TicketPdfService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@Tag(name = "Shipments", description = "Suitcases, parcels and cargo carried on the coaches, priced by the kilo "
        + "(Italy line €1.50/kg, France line €2.00/kg). ADMIN and STORE_MANAGER.")
@RestController
@RequestMapping("/api/v1/shipments")
@PreAuthorize("hasAuthority('SHIPMENT_MANAGE')")
public class ShipmentController {

    private final ShipmentService shipmentService;
    private final TicketPdfService pdfService;
    private final CurrentUserProvider currentUser;

    public ShipmentController(ShipmentService shipmentService, TicketPdfService pdfService,
                              CurrentUserProvider currentUser) {
        this.shipmentService = shipmentService;
        this.pdfService = pdfService;
        this.currentUser = currentUser;
    }

    @Operation(summary = "List shipments, newest first",
            description = "q matches the shipment number, the sender's name, phone or passport, or the receiver.")
    @GetMapping
    public ApiResponse<PageResponse<ShipmentResponse>> list(@RequestParam(required = false) ShipmentStatus status,
                                                            @RequestParam(required = false) String q,
                                                            @RequestParam(defaultValue = "0") int page,
                                                            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(shipmentService.list(status, q, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<ShipmentResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(shipmentService.get(id));
    }

    @Operation(summary = "Register a parcel taken at the counter (status ACCEPTED)",
            description = "422 CARGO_LINE_NOT_SERVED when neither end is in Italy or France.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ShipmentResponse> create(@Valid @RequestBody ShipmentRequest request) {
        return ApiResponse.ok(shipmentService.create(currentUser.require(), request));
    }

    @Operation(summary = "Correct the details (e.g. the weighed kilos); the price follows",
            description = "422 SHIPMENT_NOT_EDITABLE once paid or on the way.")
    @PutMapping("/{id}")
    public ApiResponse<ShipmentResponse> update(@PathVariable UUID id, @Valid @RequestBody ShipmentRequest request) {
        return ApiResponse.ok(shipmentService.update(id, request));
    }

    @Operation(summary = "Move the shipment along: REQUESTED → ACCEPTED → IN_TRANSIT → DELIVERED, or CANCELLED")
    @PostMapping("/{id}/status")
    public ApiResponse<ShipmentResponse> status(@PathVariable UUID id,
                                                @Valid @RequestBody ShipmentStatusRequest request) {
        return ApiResponse.ok(shipmentService.changeStatus(id, request.status()));
    }

    @Operation(summary = "Record the payment and issue the fiscal receipt",
            description = "Needs PAYMENT_RECORD too. 422 SHIPMENT_NOT_PAYABLE when cancelled or already paid.")
    @PostMapping("/{id}/payment")
    @PreAuthorize("hasAuthority('SHIPMENT_MANAGE') and hasAuthority('PAYMENT_RECORD')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ShipmentResponse> pay(@PathVariable UUID id, @Valid @RequestBody PaymentRequest request) {
        return ApiResponse.ok(shipmentService.pay(currentUser.require(), id, request.method()));
    }

    @Operation(summary = "Printable shipment note (PDF), with the fiscal invoice once paid")
    @GetMapping(value = "/{id}/note.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> note(@PathVariable UUID id) {
        ShipmentResponse shipment = shipmentService.get(id);
        byte[] pdf = pdfService.renderShipment(shipment, shipmentService.receipt(id).orElse(null));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline()
                        .filename("dergesa-" + shipment.shipmentNumber() + ".pdf").build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(pdf);
    }
}
