package com.bekotravel.busreservation.bus.service;

import com.bekotravel.busreservation.bus.dto.SeatLayoutRequest;
import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.entity.SeatPosition;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class BusLayoutTest {

    @Test
    void generatesTwoPlusTwoLayout() {
        List<BusSeat> seats = BusService.generateLayout(new Bus(), new SeatLayoutRequest(2, 4, 2));
        assertThat(seats).hasSize(8);
        assertThat(seats).extracting(BusSeat::getSeatNumber)
                .containsExactly("1A", "1B", "1C", "1D", "2A", "2B", "2C", "2D");
        assertThat(seats.subList(0, 4)).extracting(BusSeat::getPosition).containsExactly(
                SeatPosition.WINDOW, SeatPosition.AISLE, SeatPosition.AISLE, SeatPosition.WINDOW);
    }

    @Test
    void middleSeatsWithoutAisle() {
        assertThat(BusService.positionOf(2, 3, null)).isEqualTo(SeatPosition.MIDDLE);
        assertThat(BusService.positionOf(1, 3, null)).isEqualTo(SeatPosition.WINDOW);
    }
}
