package com.bekotravel.busreservation.journey.repository;

import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface JourneyRepository extends JpaRepository<Journey, UUID>, JpaSpecificationExecutor<Journey> {

    @EntityGraph(attributePaths = {"route", "bus", "store"})
    @Query("select j from Journey j where j.id = :id")
    Optional<Journey> findWithDetailsById(@Param("id") UUID id);

    /**
     * Row-level lock (SELECT ... FOR UPDATE) on the journey. Reservation creation, cancellation and journey
     * status changes for the same journey are serialized through this lock.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "5000"))
    @Query("select j from Journey j where j.id = :id")
    Optional<Journey> findByIdForUpdate(@Param("id") UUID id);

    boolean existsByBusIdAndStatusInAndArrivalTimeAfter(UUID busId, Collection<JourneyStatus> statuses,
                                                        Instant after);

    boolean existsByRouteIdAndStatusInAndDepartureTimeAfter(UUID routeId, Collection<JourneyStatus> statuses,
                                                            Instant after);

    /** Overlapping, non-cancelled journeys of the same bus (half-open intervals). */
    @Query("""
            select count(j) > 0 from Journey j
            where j.bus.id = :busId
              and j.id <> :excludeId
              and j.status in :statuses
              and j.departureTime < :arrival
              and j.arrivalTime > :departure
            """)
    boolean existsOverlappingForBus(@Param("busId") UUID busId, @Param("excludeId") UUID excludeId,
                                    @Param("statuses") Collection<JourneyStatus> statuses,
                                    @Param("departure") Instant departure, @Param("arrival") Instant arrival);
}
