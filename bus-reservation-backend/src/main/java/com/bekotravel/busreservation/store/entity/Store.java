package com.bekotravel.busreservation.store.entity;

import com.bekotravel.busreservation.common.entity.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/** A sales/operations location (agency, terminal). */
@Getter
@Setter
@Entity
@Table(name = "stores")
public class Store extends BaseEntity {

    @Column(nullable = false, length = 20, updatable = false)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    private String address;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 2)
    private String country;

    @Column(nullable = false, length = 50)
    private String timezone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StoreStatus status = StoreStatus.ACTIVE;

    /** STORE_MANAGER users assigned to this store (table store_users). Mapped by id to keep modules decoupled. */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "store_users", joinColumns = @JoinColumn(name = "store_id"))
    @Column(name = "user_id", nullable = false)
    private Set<UUID> managerIds = new HashSet<>();

    public boolean isActive() {
        return status == StoreStatus.ACTIVE;
    }
}
