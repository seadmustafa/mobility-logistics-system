package com.bekotravel.busreservation.payment.service;

/**
 * NOT_FISCALIZED: fiscalization is off (development); the receipt is printed as not fiscal.
 * PENDING: NSLF signed, waiting for the NIVF from the tax administration (must be sent within 48 hours).
 * FISCALIZED: NIVF received.
 */
public enum FiscalStatus {
    NOT_FISCALIZED, PENDING, FISCALIZED
}
