package com.bekotravel.busreservation.payment.dto;

import com.bekotravel.busreservation.reservation.dto.ReservationResponse;

/** The confirmed reservation with its ticket and the fiscal receipt of the payment. */
public record SaleResponse(ReservationResponse reservation, ReceiptResponse receipt) {
}
