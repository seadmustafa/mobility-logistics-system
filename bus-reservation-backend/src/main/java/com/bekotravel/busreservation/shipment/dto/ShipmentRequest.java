package com.bekotravel.busreservation.shipment.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * A suitcase, parcel or cargo taken at the counter (or the corrected details of one). The price is the weight
 * times the rate of the line: the destination country (or the origin country, for parcels coming back to
 * Albania) picks the Italy or France line.
 */
public record ShipmentRequest(
        @NotBlank @Size(max = 100) String senderFirstName,
        @NotBlank @Size(max = 100) String senderLastName,
        @Pattern(regexp = "^[A-Za-z0-9 -]{4,30}$") String senderPassport,
        @NotBlank @Size(max = 30) String senderPhone,
        @Size(max = 200) String receiverName,
        @Size(max = 30) String receiverPhone,
        @NotBlank @Size(max = 500) String description,
        @NotNull @DecimalMin("0.1") @DecimalMax("2000") @Digits(integer = 4, fraction = 1) BigDecimal weightKg,
        @NotBlank @Size(max = 100) String originCity,
        @NotBlank @Pattern(regexp = "^[A-Za-z]{2}$") String originCountry,
        @NotBlank @Size(max = 100) String destinationCity,
        @NotBlank @Pattern(regexp = "^[A-Za-z]{2}$") String destinationCountry,
        UUID journeyId,
        @Size(max = 500) String notes) {
}
