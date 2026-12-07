package com.bekotravel.busreservation.ticket.repository;

import com.bekotravel.busreservation.ticket.entity.Ticket;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface TicketRepository extends JpaRepository<Ticket, UUID> {

    @Query("select t from Ticket t where t.reservation.id = :reservationId")
    Optional<Ticket> findByReservationId(@Param("reservationId") UUID reservationId);

    @EntityGraph(attributePaths = {"reservation", "reservation.journey", "reservation.journey.route",
            "reservation.journey.store", "reservation.journey.bus"})
    @Query("select t from Ticket t where t.ticketNumber = :ticketNumber")
    Optional<Ticket> findWithDetailsByTicketNumber(@Param("ticketNumber") String ticketNumber);

    /** Serializes concurrent check-ins of the same ticket. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Ticket t where t.ticketNumber = :ticketNumber")
    Optional<Ticket> findByTicketNumberForUpdate(@Param("ticketNumber") String ticketNumber);

    @Query(value = "select nextval('ticket_number_seq')", nativeQuery = true)
    long nextTicketSequence();
}
