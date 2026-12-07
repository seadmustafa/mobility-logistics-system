package com.bekotravel.busreservation.reservation.service;

import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

/**
 * The one place where a reservation ends early and its seats are released: customer/staff cancellation,
 * journey cancellation and expiry of an unconfirmed hold. Callers must hold the journey lock.
 */
@Service
public class ReservationReleaseService {

    private final ReservationSeatRepository reservationSeatRepository;
    private final TicketRepository ticketRepository;

    public ReservationReleaseService(ReservationSeatRepository reservationSeatRepository,
                                     TicketRepository ticketRepository) {
        this.reservationSeatRepository = reservationSeatRepository;
        this.ticketRepository = ticketRepository;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void cancelAndRelease(Reservation reservation, Instant now) {
        reservation.setStatus(ReservationStatus.CANCELLED);
        reservation.setCancelledAt(now);
        release(reservation, now);
    }

    /** A PENDING hold that was not confirmed in time. It never had a ticket. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void expireAndRelease(Reservation reservation, Instant now) {
        reservation.setStatus(ReservationStatus.EXPIRED);
        reservation.setExpiresAt(reservation.getExpiresAt() == null ? now : reservation.getExpiresAt());
        release(reservation, now);
    }

    private void release(Reservation reservation, Instant now) {
        reservationSeatRepository.releaseByReservationId(reservation.getId(), now);
        ticketRepository.findByReservationId(reservation.getId())
                .ifPresent(ticket -> ticket.setTicketStatus(TicketStatus.CANCELLED));
    }
}
