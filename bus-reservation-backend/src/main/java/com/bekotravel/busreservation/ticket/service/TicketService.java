package com.bekotravel.busreservation.ticket.service;

import com.bekotravel.busreservation.common.exception.ReservationNotFoundException;
import com.bekotravel.busreservation.common.exception.TicketNotFoundException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.reservation.service.ReservationMapper;
import com.bekotravel.busreservation.reservation.service.ReservationNumberGenerator;
import com.bekotravel.busreservation.reservation.validation.ReservationAccessPolicy;
import com.bekotravel.busreservation.ticket.dto.TicketResponse;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class TicketService {

    private final TicketRepository ticketRepository;
    private final ReservationRepository reservationRepository;
    private final ReservationSeatRepository reservationSeatRepository;
    private final ReservationAccessPolicy accessPolicy;
    private final ReservationMapper reservationMapper;
    private final ReservationNumberGenerator numberGenerator;
    private final TicketQrSigner qrSigner;
    private final Clock clock;

    public TicketService(TicketRepository ticketRepository, ReservationRepository reservationRepository,
                         ReservationSeatRepository reservationSeatRepository, ReservationAccessPolicy accessPolicy,
                         ReservationMapper reservationMapper, ReservationNumberGenerator numberGenerator,
                         TicketQrSigner qrSigner, Clock clock) {
        this.ticketRepository = ticketRepository;
        this.reservationRepository = reservationRepository;
        this.reservationSeatRepository = reservationSeatRepository;
        this.accessPolicy = accessPolicy;
        this.reservationMapper = reservationMapper;
        this.numberGenerator = numberGenerator;
        this.qrSigner = qrSigner;
        this.clock = clock;
    }

    /** Issues the (single) ticket of a reservation inside the reservation transaction. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Ticket issue(Reservation reservation) {
        Ticket ticket = new Ticket();
        ticket.setTicketNumber(numberGenerator.nextTicketNumber());
        ticket.setReservation(reservation);
        ticket.setTicketStatus(TicketStatus.ACTIVE);
        ticket.setIssuedAt(Instant.now(clock));
        return ticketRepository.save(ticket);
    }

    public TicketResponse getForReservation(AuthenticatedUser actor, UUID reservationId) {
        Reservation reservation = reservationRepository.findWithDetailsById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        accessPolicy.assertCanView(actor, reservation);
        Ticket ticket = ticketRepository.findByReservationId(reservationId).orElseThrow(TicketNotFoundException::new);
        return toResponse(ticket, reservation);
    }

    public TicketResponse toResponse(Ticket ticket, Reservation reservation) {
        return new TicketResponse(ticket.getTicketNumber(), reservation.getReservationNumber(),
                ticket.getTicketStatus(), reservation.getStatus(), ticket.getIssuedAt(),
                qrSigner.sign(ticket.getTicketNumber()), reservationMapper.journeyInfo(reservation.getJourney()),
                reservationMapper.passengers(reservationSeatRepository.findByReservationIdWithDetails(reservation.getId())));
    }
}
