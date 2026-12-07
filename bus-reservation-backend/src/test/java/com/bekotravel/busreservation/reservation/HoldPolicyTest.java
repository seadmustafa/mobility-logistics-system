package com.bekotravel.busreservation.reservation;

import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.validation.HoldPolicy;
import com.bekotravel.busreservation.support.Fixtures;
import com.bekotravel.busreservation.support.TestProperties;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class HoldPolicyTest {

    // TestProperties: 2 h hold, 30 min booking cut-off
    private final HoldPolicy policy = new HoldPolicy(TestProperties.defaults());
    private final Instant now = Instant.parse("2026-12-01T10:00:00Z");

    @Test
    void holdsForTheConfiguredDuration() {
        Journey journey = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofDays(2)));
        assertThat(policy.holdUntil(journey, now)).isEqualTo(now.plus(Duration.ofHours(2)));
        assertThat(policy.holdUntil(journey, now, Duration.ofMinutes(45))).isEqualTo(now.plus(Duration.ofMinutes(45)));
    }

    @Test
    void neverPastTheBookingCutoff() {
        Instant departure = now.plus(Duration.ofMinutes(90));
        Journey journey = Fixtures.journey(JourneyStatus.SCHEDULED, departure);
        assertThat(policy.holdUntil(journey, now)).isEqualTo(departure.minus(Duration.ofMinutes(30)));
    }
}
