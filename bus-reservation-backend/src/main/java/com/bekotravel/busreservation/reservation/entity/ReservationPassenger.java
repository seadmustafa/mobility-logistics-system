package com.bekotravel.busreservation.reservation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import com.bekotravel.busreservation.route.entity.RouteStop;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** A traveller on a reservation. Passengers are not necessarily registered users. */
@Getter
@Setter
@Entity
@Table(name = "reservation_passengers")
public class ReservationPassenger {

    @Id
    @GeneratedValue
    @UuidGenerator
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_id", nullable = false, updatable = false)
    private Reservation reservation;

    @Column(name = "first_name", nullable = false, length = 100)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 100)
    private String lastName;

    private String email;

    @Column(length = 30)
    private String phone;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "passport_number", length = 30)
    private String passportNumber;

    /** This passenger's own stops; null = the reservation's (or the route's ends). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "boarding_stop_id")
    private RouteStop boardingStop;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "drop_off_stop_id")
    private RouteStop dropOffStop;

    /** Ticket price for this passenger's stops (null on older reservations: the journey price applied). */
    @Column(precision = 10, scale = 2)
    private BigDecimal fare;

    @Column(name = "extra_luggage_kg", nullable = false, precision = 6, scale = 1)
    private BigDecimal extraLuggageKg = BigDecimal.ZERO;

    @Column(name = "luggage_fee", nullable = false, precision = 10, scale = 2)
    private BigDecimal luggageFee = BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
