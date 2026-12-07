package com.bekotravel.busreservation.journey;

import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JourneyStatusTest {

    @Test
    void lifecycleTransitions() {
        assertThat(JourneyStatus.SCHEDULED.canTransitionTo(JourneyStatus.BOARDING)).isTrue();
        assertThat(JourneyStatus.BOARDING.canTransitionTo(JourneyStatus.DEPARTED)).isTrue();
        assertThat(JourneyStatus.DEPARTED.canTransitionTo(JourneyStatus.COMPLETED)).isTrue();
        assertThat(JourneyStatus.SCHEDULED.canTransitionTo(JourneyStatus.CANCELLED)).isTrue();

        assertThat(JourneyStatus.DEPARTED.canTransitionTo(JourneyStatus.CANCELLED)).isFalse();
        assertThat(JourneyStatus.COMPLETED.canTransitionTo(JourneyStatus.SCHEDULED)).isFalse();
        assertThat(JourneyStatus.CANCELLED.canTransitionTo(JourneyStatus.SCHEDULED)).isFalse();
    }

    @Test
    void onlyScheduledAndBoardingAcceptReservations() {
        assertThat(JourneyStatus.SCHEDULED.acceptsReservations()).isTrue();
        assertThat(JourneyStatus.BOARDING.acceptsReservations()).isTrue();
        assertThat(JourneyStatus.CANCELLED.acceptsReservations()).isFalse();
        assertThat(JourneyStatus.DEPARTED.acceptsReservations()).isFalse();
    }
}
