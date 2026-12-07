package com.bekotravel.busreservation.reservation.entity;

import com.bekotravel.busreservation.common.entity.BaseEntity;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.route.entity.RouteStop;
import com.bekotravel.busreservation.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Entity
@Table(name = "reservations")
public class Reservation extends BaseEntity {

    /** Public, human readable identifier, e.g. RES-20261001-000123. */
    @Column(name = "reservation_number", nullable = false, length = 30, updatable = false)
    private String reservationNumber;

    /** Customer account owning the reservation; null for walk-in and website customers. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "journey_id", nullable = false, updatable = false)
    private Journey journey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, updatable = false)
    private ReservationSource source;

    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false, length = 3)
    private String currency;

    /** Authenticated user who created the reservation (customer or staff); null for website bookings. */
    @Column(name = "created_by", updatable = false)
    private UUID createdBy;

    /** End of the seat hold of a PENDING reservation. */
    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @Column(name = "confirmed_by")
    private UUID confirmedBy;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    /** Contact of the person who booked on the website. Phone is normalized, e.g. +355691234567. */
    @Column(name = "contact_name", length = 200)
    private String contactName;

    @Column(name = "contact_phone", length = 20)
    private String contactPhone;

    @Column(name = "contact_email", length = 255)
    private String contactEmail;

    @Column(length = 500)
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "boarding_stop_id")
    private RouteStop boardingStop;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "drop_off_stop_id")
    private RouteStop dropOffStop;

    @OneToMany(mappedBy = "reservation")
    @OrderBy("createdAt ASC")
    private List<ReservationPassenger> passengers = new ArrayList<>();

    @OneToMany(mappedBy = "reservation")
    private List<ReservationSeat> seats = new ArrayList<>();

    public boolean isOwnedBy(UUID userId) {
        return user != null && user.getId().equals(userId);
    }

    /** A PENDING hold whose time is up (the expiry job may not have run yet). */
    public boolean isHoldExpired(Instant now) {
        return status == ReservationStatus.PENDING && expiresAt != null && !expiresAt.isAfter(now);
    }
}
