package com.bekotravel.busreservation.journey.entity;

import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.common.entity.BaseEntity;
import com.bekotravel.busreservation.route.entity.Route;
import com.bekotravel.busreservation.store.entity.Store;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/** A concrete scheduled trip of a bus on a route. All instants are stored in UTC (timestamptz). */
@Getter
@Setter
@Entity
@Table(name = "journeys")
public class Journey extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private Route route;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bus_id", nullable = false)
    private Bus bus;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @Column(name = "departure_time", nullable = false)
    private Instant departureTime;

    @Column(name = "arrival_time", nullable = false)
    private Instant arrivalTime;

    /** Price per seat. */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false, length = 3)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private JourneyStatus status = JourneyStatus.SCHEDULED;

    public boolean hasDeparted(Instant now) {
        return status == JourneyStatus.DEPARTED || status == JourneyStatus.COMPLETED || !departureTime.isAfter(now);
    }
}
