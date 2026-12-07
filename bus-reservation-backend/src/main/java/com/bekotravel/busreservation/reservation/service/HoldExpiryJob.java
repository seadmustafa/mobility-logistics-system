package com.bekotravel.busreservation.reservation.service;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Instant;

/**
 * Releases the seats of website holds that were not confirmed in time. Runs every
 * {@code app.booking.hold-expiry.check-interval} (default one minute). Disabled in the test profile, where
 * tests call {@link ReservationHoldService#expireDueHolds(Instant)} directly with a chosen time.
 * <p>
 * Single instance assumed. With several backend instances it is still safe (every hold is expired under
 * the journey row lock and re-checked), only redundant; add ShedLock if that ever matters.
 */
@Component
@ConditionalOnProperty(prefix = "app.booking.hold-expiry", name = "enabled", havingValue = "true",
        matchIfMissing = true)
public class HoldExpiryJob {

    private final ReservationHoldService holdService;
    private final Clock clock;

    public HoldExpiryJob(ReservationHoldService holdService, Clock clock) {
        this.holdService = holdService;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${app.booking.hold-expiry.check-interval:PT1M}", initialDelayString = "PT20S")
    public void expireHolds() {
        holdService.expireDueHolds(Instant.now(clock));
    }
}
