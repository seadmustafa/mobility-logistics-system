package com.bekotravel.busreservation.payment.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Default gateway: no CIS connection configured; signed receipts wait as PENDING. Replace this bean with a
 * CIS client (or a certified provider's API client) to fiscalize in real time.
 */
@Slf4j
@Component
public class PendingFiscalizationGateway implements FiscalizationGateway {

    @Override
    public String register(ReceiptRecord receipt) {
        log.warn("Receipt {} signed (NSLF {}) but no CIS connection is configured: fiscalize it within 48 hours",
                receipt.receiptNumber(), receipt.iic());
        return null;
    }
}
