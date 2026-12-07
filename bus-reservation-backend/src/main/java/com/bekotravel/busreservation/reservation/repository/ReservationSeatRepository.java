package com.bekotravel.busreservation.reservation.repository;

import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface ReservationSeatRepository extends JpaRepository<ReservationSeat, UUID> {

    @Query("select rs.seat.id from ReservationSeat rs where rs.journey.id = :journeyId and rs.releasedAt is null")
    Set<UUID> findActiveSeatIdsByJourneyId(@Param("journeyId") UUID journeyId);

    @Query("""
            select rs.seat.seatNumber from ReservationSeat rs
            where rs.journey.id = :journeyId and rs.seat.id in :seatIds and rs.releasedAt is null
            """)
    List<String> findTakenSeatNumbers(@Param("journeyId") UUID journeyId, @Param("seatIds") Collection<UUID> seatIds);

    /** Rows of [journeyId, count] of active assignments on active seats. */
    @Query("""
            select rs.journey.id, count(rs) from ReservationSeat rs
            where rs.journey.id in :journeyIds and rs.releasedAt is null and rs.seat.status = com.bekotravel.busreservation.bus.entity.SeatStatus.ACTIVE
            group by rs.journey.id
            """)
    List<Object[]> countActiveByJourneyIds(@Param("journeyIds") Collection<UUID> journeyIds);

    @Query("""
            select rs from ReservationSeat rs
            join fetch rs.seat join fetch rs.passenger
            where rs.reservation.id = :reservationId
            order by rs.seat.rowNumber, rs.seat.columnNumber
            """)
    List<ReservationSeat> findByReservationIdWithDetails(@Param("reservationId") UUID reservationId);

    @Modifying(flushAutomatically = true)
    @Query("update ReservationSeat rs set rs.releasedAt = :now where rs.reservation.id = :reservationId and rs.releasedAt is null")
    int releaseByReservationId(@Param("reservationId") UUID reservationId, @Param("now") Instant now);
}
