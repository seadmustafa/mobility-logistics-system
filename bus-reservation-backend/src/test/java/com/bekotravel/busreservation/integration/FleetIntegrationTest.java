package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.journey.dto.JourneyResponse;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import com.bekotravel.busreservation.support.TestData;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Two 17-seat shuttles serve daily departures on both lines, so a vehicle may be planned on departures that
 * overlap in time (app.fleet.allow-overlapping-trips, true by default); each departure has its own seats.
 */
class FleetIntegrationTest extends AbstractIntegrationTest {

    @Test
    void aShuttleCanBePlannedOnOverlappingDailyDepartures() {
        TestData.Scenario first = testData.scenario(Duration.ofDays(2));
        JourneyResponse overlapping = testData.journey(first.route().id(), first.bus().id(), first.store().id(),
                first.journey().departureTime().plus(Duration.ofHours(6))); // the first is still on the road

        assertThat(overlapping.id()).isNotEqualTo(first.journey().id());
        assertThat(overlapping.availableSeats()).isEqualTo(first.journey().availableSeats());
    }
}
