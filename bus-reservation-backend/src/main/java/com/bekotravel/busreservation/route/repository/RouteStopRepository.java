package com.bekotravel.busreservation.route.repository;

import com.bekotravel.busreservation.route.entity.RouteStop;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RouteStopRepository extends JpaRepository<RouteStop, UUID> {

    @Query("select s from RouteStop s where s.route.id = :routeId order by s.sequenceNumber")
    List<RouteStop> findByRouteIdOrdered(@Param("routeId") UUID routeId);

    @Query("select s from RouteStop s where s.route.id in :routeIds order by s.route.id, s.sequenceNumber")
    List<RouteStop> findByRouteIdInOrdered(@Param("routeIds") Collection<UUID> routeIds);

    @Query("select s from RouteStop s where s.id = :stopId and s.route.id = :routeId")
    Optional<RouteStop> findByIdAndRouteId(@Param("stopId") UUID stopId, @Param("routeId") UUID routeId);
}
