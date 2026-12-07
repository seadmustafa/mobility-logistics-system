package com.bekotravel.busreservation.reservation.validation;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.journey.entity.Journey;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;

/** How long a website booking holds its seats. Pure rules, no I/O. */
@Component
public class HoldPolicy {

    private final AppProperties.Booking booking;

    public HoldPolicy(AppProperties properties) {
        this.booking = properties.booking();
    }

    /** Default hold: the configured duration from now. */
    public Instant holdUntil(Journey journey, Instant now) {
        return holdUntil(journey, now, booking.holdDuration());
    }

    /**
     * A hold never outlives the booking cut-off: a bus leaving in 90 minutes is held until 30 minutes
     * before departure, not for two hours.
     */
    public Instant holdUntil(Journey journey, Instant now, Duration duration) {
        Instant requested = now.plus(duration);
        Instant cutoff = journey.getDepartureTime().minus(booking.bookingCutoff());
        return requested.isBefore(cutoff) ? requested : cutoff;
    }

    public int maxActiveHoldsPerPhone() {
        return booking.maxActiveHoldsPerPhone();
    }
}
