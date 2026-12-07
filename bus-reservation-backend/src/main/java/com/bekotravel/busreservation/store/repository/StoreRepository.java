package com.bekotravel.busreservation.store.repository;

import com.bekotravel.busreservation.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface StoreRepository extends JpaRepository<Store, UUID>, JpaSpecificationExecutor<Store> {

    @Query("select s.id from Store s join s.managerIds m where m = :userId")
    Set<UUID> findStoreIdsByManagerId(@Param("userId") UUID userId);

    @Query("select s from Store s join s.managerIds m where m = :userId")
    List<Store> findByManagerId(@Param("userId") UUID userId);

    @Query("select count(s) > 0 from Store s where upper(s.code) = upper(:code)")
    boolean existsByCodeIgnoreCase(@Param("code") String code);
}
