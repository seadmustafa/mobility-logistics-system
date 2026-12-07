package com.bekotravel.busreservation.bus.repository;

import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.entity.SeatStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BusSeatRepository extends JpaRepository<BusSeat, UUID> {

    @Query("select s from BusSeat s where s.bus.id = :busId order by s.rowNumber, s.columnNumber")
    List<BusSeat> findByBusIdOrdered(@Param("busId") UUID busId);

    @Query("select s from BusSeat s where s.id = :seatId and s.bus.id = :busId")
    Optional<BusSeat> findByIdAndBusId(@Param("seatId") UUID seatId, @Param("busId") UUID busId);

    @Query("select s from BusSeat s where s.id in :ids")
    List<BusSeat> findAllByIdIn(@Param("ids") Collection<UUID> ids);

    long countByBusId(UUID busId);

    /** Rows of [busId, number of ACTIVE seats]. */
    @Query("""
            select s.bus.id, count(s) from BusSeat s
            where s.bus.id in :busIds and s.status = com.bekotravel.busreservation.bus.entity.SeatStatus.ACTIVE
            group by s.bus.id
            """)
    List<Object[]> countActiveByBusIds(@Param("busIds") Collection<UUID> busIds);

    long countByBusIdAndStatus(UUID busId, SeatStatus status);
}
