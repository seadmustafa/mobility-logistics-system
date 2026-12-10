package com.bekotravel.busreservation.payment.dto;

import com.bekotravel.busreservation.payment.service.FiscalStatus;
import com.bekotravel.busreservation.payment.service.PaymentMethod;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * The fiscal receipt of a paid reservation or shipment (one of reservationId and shipmentId is set).
 *
 * @param iic        NSLF (issuer security code), null when fiscalization is off
 * @param fic        NIVF (unique invoice identifier from the tax administration), null until received
 * @param verifyUrl  URL of the tax administration's verification page (the receipt QR code)
 */
public record ReceiptResponse(UUID id, UUID reservationId, UUID shipmentId, String receiptNumber, Instant issuedAt,
                              String sellerNuis, String businessUnitCode, String tcrCode, String softwareCode,
                              String operatorCode, PaymentMethod paymentMethod, String currency,
                              BigDecimal exchangeRate, BigDecimal netAmount, BigDecimal vatRate,
                              BigDecimal vatAmount, BigDecimal totalAmount, String vatExemption, String iic,
                              String fic, FiscalStatus fiscalStatus, String verifyUrl) {
}
