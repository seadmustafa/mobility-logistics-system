package com.bekotravel.busreservation.route.repository;

import com.bekotravel.busreservation.route.entity.Route;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface RouteRepository extends JpaRepository<Route, UUID>, JpaSpecificationExecutor<Route> {

    @Query("select count(r) > 0 from Route r where upper(r.code) = upper(:code)")
    boolean existsByCodeIgnoreCase(@Param("code") String code);
}
