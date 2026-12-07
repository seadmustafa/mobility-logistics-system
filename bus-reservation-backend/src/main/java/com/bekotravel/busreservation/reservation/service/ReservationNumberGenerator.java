package com.bekotravel.busreservation.reservation.service;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

/** Human readable public identifiers backed by PostgreSQL sequences (unique, race-free). */
@Component
public class ReservationNumberGenerator {

    private static final DateTimeFormatter DATE = DateTimeFormatter.BASIC_ISO_DATE;

    private final ReservationRepository reservationRepository;
    private final TicketRepository ticketRepository;
    private final AppProperties.Booking booking;
    private final Clock clock;

    public ReservationNumberGenerator(ReservationRepository reservationRepository,
                                      TicketRepository ticketRepository, AppProperties properties, Clock clock) {
        this.reservationRepository = reservationRepository;
        this.ticketRepository = ticketRepository;
        this.booking = properties.booking();
        this.clock = clock;
    }

    /** e.g. RES-20261001-000123 */
    public String nextReservationNumber() {
        return "RES-" + today() + "-" + String.format("%06d", reservationRepository.nextReservationSequence());
    }

    /** e.g. TKT-20261001-000123 */
    public String nextTicketNumber() {
        return "TKT-" + today() + "-" + String.format("%06d", ticketRepository.nextTicketSequence());
    }

    private String today() {
        return LocalDate.now(clock.withZone(booking.businessTimezone())).format(DATE);
    }
}
