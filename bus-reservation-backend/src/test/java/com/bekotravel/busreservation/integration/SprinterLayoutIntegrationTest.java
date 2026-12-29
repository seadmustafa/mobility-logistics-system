package com.bekotravel.busreservation.integration;

import com.bekotravel.busreservation.bus.dto.BusRequest;
import com.bekotravel.busreservation.bus.dto.BusResponse;
import com.bekotravel.busreservation.bus.entity.BusType;
import com.bekotravel.busreservation.bus.entity.SeatLayoutPreset;
import com.bekotravel.busreservation.bus.service.BusService;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.journey.dto.JourneyResponse;
import com.bekotravel.busreservation.journey.dto.JourneySeatResponse;
import com.bekotravel.busreservation.journey.dto.SeatAvailability;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The Sprinter Transfer 45 preset: 17 seats, the back of the vehicle kept for luggage. */
class SprinterLayoutIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    BusService busService;

    @Test
    void hasSeventeenSeatsAndTheDoorOnTheRight() {
        UUID store = testData.store().id();
        BusResponse bus = busService.create(new BusRequest("SPR-" + UUID.randomUUID().toString().substring(0, 6),
                "Sprinter", BusType.MINIBUS, 17, store, null, SeatLayoutPreset.SPRINTER_TRANSFER_45));
        JourneyResponse journey = testData.journey(testData.route().id(), bus.id(), store,
                Instant.now().plus(Duration.ofDays(3)));

        List<JourneySeatResponse> seats = testData.seats(journey.id());
        assertThat(seats).hasSize(17).allMatch(s -> s.status() == SeatAvailability.AVAILABLE);
        assertThat(journey.availableSeats()).isEqualTo(17);
        // The cab seat next to the driver sits in the right-hand column of the first row; the door leaves
        // the right-hand column of row 2 empty.
        assertThat(seats).filteredOn(s -> s.rowNumber() == 1).singleElement()
                .satisfies(s -> assertThat(s.columnNumber()).isEqualTo(4));
        assertThat(seats).filteredOn(s -> s.rowNumber() == 2).extracting(JourneySeatResponse::columnNumber)
                .containsExactly(1, 2);
        assertThat(seats).filteredOn(s -> s.rowNumber() == 7).extracting(JourneySeatResponse::seatNumber)
                .containsExactly("16", "17");
    }

    @Test
    void capacityMustHoldAllSeventeenSeats() {
        UUID store = testData.store().id();
        assertThatThrownBy(() -> busService.create(new BusRequest("SPR-" + UUID.randomUUID().toString().substring(0, 6),
                "Sprinter", BusType.MINIBUS, 16, store, null, SeatLayoutPreset.SPRINTER_TRANSFER_45)))
                .isInstanceOf(BusinessException.class);
    }
}
