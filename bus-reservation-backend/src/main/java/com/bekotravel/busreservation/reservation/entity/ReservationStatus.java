package com.bekotravel.busreservation.reservation.entity;

import java.util.EnumSet;
import java.util.Set;

/**
 * Reservation lifecycle.
 * <ul>
 *   <li>PENDING: a website booking holding its seats until {@code expiresAt}; staff confirm it.</li>
 *   <li>CONFIRMED: seats sold, ticket issued.</li>
 *   <li>CANCELLED: cancelled by the customer or staff; seats released.</li>
 *   <li>EXPIRED: a PENDING hold that was not confirmed in time; seats released.</li>
 *   <li>COMPLETED / NO_SHOW: after the journey.</li>
 * </ul>
 */
public enum ReservationStatus {
    PENDING, CONFIRMED, CANCELLED, EXPIRED, COMPLETED, NO_SHOW;

    /** Reservations in these states hold their seats. */
    public static Set<ReservationStatus> active() {
        return EnumSet.of(PENDING, CONFIRMED);
    }

    public boolean isActive() {
        return active().contains(this);
    }
}
