package com.bekotravel.busreservation.checkin.repository;

import com.bekotravel.busreservation.checkin.entity.CheckIn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface CheckInRepository extends JpaRepository<CheckIn, UUID> {

    @Query("""
            select c from CheckIn c
            where c.ticket.id = :ticketId
              and c.status = com.bekotravel.busreservation.checkin.entity.CheckInStatus.CHECKED_IN
            """)
    Optional<CheckIn> findActiveByTicketId(@Param("ticketId") UUID ticketId);
}
