package com.bekotravel.busreservation.route.entity;

import com.bekotravel.busreservation.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Ordered stop of a route; offsets are minutes relative to the journey departure. {@code fare} is the price of a
 * ticket between Albania and this stop (either direction); null for Albanian stops. See {@code FareCalculator}.
 */
@Getter
@Setter
@Entity
@Table(name = "route_stops")
public class RouteStop extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false, updatable = false)
    private Route route;

    @Column(name = "stop_name", nullable = false, length = 150)
    private String stopName;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 2)
    private String country;

    @Column(name = "sequence_number", nullable = false)
    private int sequenceNumber;

    @Column(name = "arrival_offset_minutes")
    private Integer arrivalOffsetMinutes;

    @Column(name = "departure_offset_minutes")
    private Integer departureOffsetMinutes;

    @Column(precision = 10, scale = 2)
    private BigDecimal fare;
}
