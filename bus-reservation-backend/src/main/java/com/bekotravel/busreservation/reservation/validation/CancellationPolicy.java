package com.bekotravel.busreservation.reservation.validation;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.ReservationNotCancellableException;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import org.springframework.stereotype.Component;

import java.time.Instant;

/**
 * Centralized cancellation rules:
 * <ul>
 *   <li>only PENDING/CONFIRMED reservations can be cancelled;</li>
 *   <li>never after the journey has departed (or is departing now);</li>
 *   <li>customers must cancel at least {@code app.booking.customer-cancellation-deadline} before departure;
 *       staff with RESERVATION_CANCEL may cancel until departure.</li>
 * </ul>
 */
@Component
public class CancellationPolicy {

    private final AppProperties.Booking booking;

    public CancellationPolicy(AppProperties properties) {
        this.booking = properties.booking();
    }

    public void assertCancellable(Reservation reservation, Journey journey, boolean staffOverride, Instant now) {
        if (!reservation.getStatus().isActive()) {
            throw new ReservationNotCancellableException();
        }
        if (journey.hasDeparted(now)) {
            throw new ReservationNotCancellableException();
        }
        if (!staffOverride && !journey.getDepartureTime().isAfter(now.plus(booking.customerCancellationDeadline()))) {
            throw new ReservationNotCancellableException(ErrorCode.CANCELLATION_DEADLINE_PASSED);
        }
    }
}
