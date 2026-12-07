package com.bekotravel.busreservation.payment.service;

/**
 * Sends a signed receipt to the tax administration's Central Invoicing System (CIS) and returns the NIVF
 * (FIC). The CIS is a signed SOAP service ("RegisterInvoiceRequest"); many businesses use a certified
 * fiscalization provider's API instead. Until an implementation is configured, receipts stay PENDING and must
 * be fiscalized within 48 hours (Law 87/2019).
 */
public interface FiscalizationGateway {

    /** @return the NIVF, or null when the receipt could not be sent now (it stays PENDING) */
    String register(ReceiptRecord receipt);
}
