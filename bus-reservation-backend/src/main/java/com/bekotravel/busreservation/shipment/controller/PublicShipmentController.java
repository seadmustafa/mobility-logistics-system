package com.bekotravel.busreservation.shipment.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.web.PublicRateLimiter;
import com.bekotravel.busreservation.common.web.RequestMetadata;
import com.bekotravel.busreservation.shipment.dto.PublicShipmentRequest;
import com.bekotravel.busreservation.shipment.dto.PublicShipmentResponse;
import com.bekotravel.busreservation.shipment.service.ShipmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Public shipments", description = "Website shipment calculator: the customer sends the details and an "
        + "estimated weight; the office weighs the parcel, confirms the price and takes the payment.")
@RestController
@RequestMapping("/api/v1/public/shipments")
public class PublicShipmentController {

    private final ShipmentService shipmentService;
    private final PublicRateLimiter rateLimiter;

    public PublicShipmentController(ShipmentService shipmentService, PublicRateLimiter rateLimiter) {
        this.shipmentService = shipmentService;
        this.rateLimiter = rateLimiter;
    }

    @Operation(summary = "Request a shipment (status REQUESTED) and get the estimated price",
            description = "422 CARGO_LINE_NOT_SERVED, 429 TOO_MANY_REQUESTS.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<PublicShipmentResponse> request(@Valid @RequestBody PublicShipmentRequest request) {
        rateLimiter.acquire(PublicRateLimiter.Bucket.RESERVATION, RequestMetadata.clientIp());
        return ApiResponse.ok(shipmentService.request(request));
    }
}
