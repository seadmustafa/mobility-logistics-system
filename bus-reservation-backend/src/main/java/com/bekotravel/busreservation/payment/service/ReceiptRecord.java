package com.bekotravel.busreservation.payment.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** A stored fiscal receipt (row of fiscal_receipts): for a reservation or for a shipment. */
public record ReceiptRecord(UUID id, UUID reservationId, UUID shipmentId, String receiptNumber, int ordNumber, int year,
                            Instant issuedAt, String sellerNuis, String sellerName, String sellerAddress,
                            String businessUnitCode, String tcrCode, String softwareCode, String operatorCode,
                            PaymentMethod paymentMethod, String currency, BigDecimal exchangeRate,
                            BigDecimal netAmount, BigDecimal vatRate, BigDecimal vatAmount, BigDecimal totalAmount,
                            String vatExemption, String iic, String iicSignature, String fic,
                            FiscalStatus fiscalStatus, UUID paidBy) {
}
