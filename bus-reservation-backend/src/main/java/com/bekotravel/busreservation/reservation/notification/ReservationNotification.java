package com.bekotravel.busreservation.reservation.notification;

import com.bekotravel.busreservation.reservation.entity.Reservation;

import java.time.Instant;

/**
 * Snapshot of a reservation event, taken inside the transaction so listeners never touch lazy entities.
 * Delivered to {@link ReservationNotifier} only after the transaction committed.
 */
public record ReservationNotification(Type type, String reservationNumber, String routeName,
                                      Instant departureTime, Instant expiresAt, String contactName,
                                      String contactPhone, int passengers) {

    public enum Type { HOLD_CREATED, CONFIRMED, HOLD_EXPIRED }

    public static ReservationNotification of(Type type, Reservation r, int passengers) {
        return new ReservationNotification(type, r.getReservationNumber(), r.getJourney().getRoute().getName(),
                r.getJourney().getDepartureTime(), r.getExpiresAt(), r.getContactName(), r.getContactPhone(),
                passengers);
    }
}
