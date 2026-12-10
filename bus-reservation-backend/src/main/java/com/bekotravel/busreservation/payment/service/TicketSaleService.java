package com.bekotravel.busreservation.payment.service;

import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.payment.dto.ReceiptResponse;
import com.bekotravel.busreservation.payment.dto.SaleRequest;
import com.bekotravel.busreservation.payment.dto.SaleResponse;
import com.bekotravel.busreservation.reservation.dto.ReservationResponse;
import com.bekotravel.busreservation.reservation.service.ReservationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Selling a ticket at the counter without a prior reservation: the booking is created confirmed (with its
 * ticket) and paid in the same transaction, so a failed payment leaves no seat taken.
 */
@Service
public class TicketSaleService {

    private final ReservationService reservationService;
    private final PaymentService paymentService;

    public TicketSaleService(ReservationService reservationService, PaymentService paymentService) {
        this.reservationService = reservationService;
        this.paymentService = paymentService;
    }

    @Transactional
    public SaleResponse sell(AuthenticatedUser actor, SaleRequest request) {
        ReservationResponse reservation = reservationService.create(actor, request.reservation());
        ReceiptResponse receipt = paymentService.recordPayment(actor, reservation.id(), request.paymentMethod());
        return new SaleResponse(reservation, receipt);
    }
}
