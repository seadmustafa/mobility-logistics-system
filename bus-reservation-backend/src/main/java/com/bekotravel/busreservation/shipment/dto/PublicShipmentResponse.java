package com.bekotravel.busreservation.shipment.dto;

import java.math.BigDecimal;

/** What the website shows after a shipment request: the reference to quote on WhatsApp and the estimate. */
public record PublicShipmentResponse(String shipmentNumber, ShipmentStatus status, String lineCountry,
                                     BigDecimal weightKg, BigDecimal ratePerKg, BigDecimal amount, String currency) {
}
