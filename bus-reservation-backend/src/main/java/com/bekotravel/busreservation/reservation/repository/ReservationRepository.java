package com.bekotravel.busreservation.reservation.repository;

import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReservationRepository extends JpaRepository<Reservation, UUID>,
        JpaSpecificationExecutor<Reservation> {

    @EntityGraph(attributePaths = {"journey", "journey.route", "journey.bus", "journey.store", "user"})
    @Query("select r from Reservation r where r.id = :id")
    Optional<Reservation> findWithDetailsById(@Param("id") UUID id);

    /** Reservation lists: everything a summary row shows in one query (no N+1). */
    @Override
    @EntityGraph(attributePaths = {"journey", "journey.route", "journey.store", "user", "boardingStop", "dropOffStop"})
    Page<Reservation> findAll(Specification<Reservation> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"journey", "journey.route", "journey.store", "boardingStop", "dropOffStop"})
    @Query("select r from Reservation r where r.reservationNumber = :number")
    Optional<Reservation> findWithDetailsByReservationNumber(@Param("number") String number);

    @Query("select r from Reservation r where r.journey.id = :journeyId and r.status in :statuses")
    List<Reservation> findByJourneyIdAndStatusIn(@Param("journeyId") UUID journeyId,
                                                 @Param("statuses") Collection<ReservationStatus> statuses);

    @Query("select r.journey.id from Reservation r where r.id = :id")
    Optional<UUID> findJourneyIdById(@Param("id") UUID id);

    /** Active website holds of one (normalized) phone number. */
    @Query("select count(r) from Reservation r where r.contactPhone = :phone and r.status = :status")
    long countByContactPhoneAndStatus(@Param("phone") String phone, @Param("status") ReservationStatus status);

    /** PENDING holds whose time is up, oldest first. */
    @Query("""
            select r.id from Reservation r
            where r.status = com.bekotravel.busreservation.reservation.entity.ReservationStatus.PENDING
              and r.expiresAt <= :now
            order by r.expiresAt
            """)
    List<UUID> findDueHoldIds(@Param("now") Instant now, Pageable pageable);

    @Query(value = "select nextval('reservation_number_seq')", nativeQuery = true)
    long nextReservationSequence();
}
