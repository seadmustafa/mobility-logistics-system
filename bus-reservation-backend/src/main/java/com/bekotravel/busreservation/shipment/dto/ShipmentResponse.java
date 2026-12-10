package com.bekotravel.busreservation.shipment.dto;

import com.bekotravel.busreservation.payment.dto.ReceiptResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** A shipment as staff see it, with its trip (if assigned) and its fiscal receipt (null until paid). */
public record ShipmentResponse(
        UUID id,
        String shipmentNumber,
        ShipmentStatus status,
        String source,
        String senderFirstName,
        String senderLastName,
        String senderPassport,
        String senderPhone,
        String receiverName,
        String receiverPhone,
        String description,
        BigDecimal weightKg,
        String originCity,
        String destinationCity,
        String lineCountry,
        BigDecimal ratePerKg,
        BigDecimal amount,
        String currency,
        JourneyInfo journey,
        String notes,
        boolean paid,
        ReceiptResponse receipt,
        Instant createdAt,
        Instant updatedAt) {

    public record JourneyInfo(UUID id, String routeName, Instant departureTime, String busRegistration) {
    }
}
