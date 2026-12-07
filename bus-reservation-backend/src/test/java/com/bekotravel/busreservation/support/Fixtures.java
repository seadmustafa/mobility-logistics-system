package com.bekotravel.busreservation.support;

import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.entity.SeatStatus;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.store.entity.Store;
import com.bekotravel.busreservation.user.entity.User;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** In-memory entities for unit tests. */
public final class Fixtures {

    private Fixtures() {
    }

    public static <T> T withId(T entity, UUID id) {
        ReflectionTestUtils.setField(entity, "id", id);
        return entity;
    }

    public static Store store() {
        return withId(new Store(), UUID.randomUUID());
    }

    public static Bus bus() {
        Bus bus = withId(new Bus(), UUID.randomUUID());
        bus.setStore(store());
        return bus;
    }

    public static BusSeat seat(Bus bus, SeatStatus status) {
        BusSeat seat = withId(new BusSeat(), UUID.randomUUID());
        seat.setBus(bus);
        seat.setStatus(status);
        seat.setSeatNumber("1A");
        return seat;
    }

    public static Journey journey(JourneyStatus status, Instant departure) {
        Journey journey = withId(new Journey(), UUID.randomUUID());
        journey.setStatus(status);
        journey.setDepartureTime(departure);
        journey.setArrivalTime(departure.plusSeconds(3600 * 20));
        journey.setBus(bus());
        journey.setStore(store());
        journey.setPrice(new BigDecimal("50.00"));
        journey.setCurrency("EUR");
        return journey;
    }

    public static Reservation reservation(Journey journey, ReservationStatus status, UUID ownerId) {
        Reservation r = withId(new Reservation(), UUID.randomUUID());
        r.setJourney(journey);
        r.setStatus(status);
        if (ownerId != null) {
            r.setUser(withId(new User(), ownerId));
        }
        return r;
    }
}
