package com.bekotravel.busreservation.shipment.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Website shipment calculator: the customer's details and an estimated weight. The office confirms the weight
 * when the parcel is handed in, so the price shown is an estimate.
 */
public record PublicShipmentRequest(
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @Pattern(regexp = "^[A-Za-z0-9 -]{4,30}$") String passportNumber,
        @NotBlank @Size(max = 30) String phone,
        @NotBlank @Size(max = 500) String description,
        @NotNull @DecimalMin("0.1") @DecimalMax("2000") @Digits(integer = 4, fraction = 1) BigDecimal weightKg,
        @NotBlank @Size(max = 100) String originCity,
        @NotBlank @Pattern(regexp = "^[A-Za-z]{2}$") String originCountry,
        @NotBlank @Size(max = 100) String destinationCity,
        @NotBlank @Pattern(regexp = "^[A-Za-z]{2}$") String destinationCountry) {
}
