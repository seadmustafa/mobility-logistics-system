package com.bekotravel.busreservation.bus.repository;

import com.bekotravel.busreservation.bus.entity.Bus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface BusRepository extends JpaRepository<Bus, UUID>, JpaSpecificationExecutor<Bus> {

    @EntityGraph(attributePaths = "store")
    @Query("select b from Bus b where b.id = :id")
    Optional<Bus> findWithStoreById(@Param("id") UUID id);

    @Query("select count(b) > 0 from Bus b where upper(b.registrationNumber) = upper(:reg)")
    boolean existsByRegistrationNumberIgnoreCase(@Param("reg") String registrationNumber);

    @Query("select count(b) > 0 from Bus b where upper(b.registrationNumber) = upper(:reg) and b.id <> :id")
    boolean existsByRegistrationNumberIgnoreCaseAndIdNot(@Param("reg") String registrationNumber,
                                                         @Param("id") UUID id);
}
