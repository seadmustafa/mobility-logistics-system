package com.bekotravel.busreservation.reservation;

import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.entity.SeatStatus;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.dto.CreateReservationRequest;
import com.bekotravel.busreservation.reservation.dto.PassengerRequest;
import com.bekotravel.busreservation.reservation.validation.ReservationPolicy;
import com.bekotravel.busreservation.support.Fixtures;
import com.bekotravel.busreservation.support.TestProperties;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ReservationPolicyTest {

    private final ReservationPolicy policy = new ReservationPolicy(TestProperties.defaults());
    private final Instant now = Instant.parse("2026-10-01T10:00:00Z");
    private final PassengerRequest passenger = new PassengerRequest("A", "B", null, null, null);

    @Test
    void passengerAndSeatCountsMustMatch() {
        var request = new CreateReservationRequest(UUID.randomUUID(), List.of(passenger, passenger),
                List.of(UUID.randomUUID()), null);
        assertCode(() -> policy.validateRequestShape(request), ErrorCode.PASSENGER_SEAT_MISMATCH);
    }

    @Test
    void duplicateSeatsAreRejected() {
        UUID seat = UUID.randomUUID();
        var request = new CreateReservationRequest(UUID.randomUUID(), List.of(passenger, passenger),
                List.of(seat, seat), null);
        assertCode(() -> policy.validateRequestShape(request), ErrorCode.DUPLICATE_SEAT_SELECTION);
    }

    @Test
    void tooManySeatsAreRejected() {
        List<UUID> seats = java.util.stream.Stream.generate(UUID::randomUUID).limit(11).toList();
        var request = new CreateReservationRequest(UUID.randomUUID(), Collections.nCopies(11, passenger), seats, null);
        assertCode(() -> policy.validateRequestShape(request), ErrorCode.TOO_MANY_SEATS);
    }

    @Test
    void cancelledOrDepartedJourneysAreNotBookable() {
        assertCode(() -> policy.validateJourneyBookable(
                Fixtures.journey(JourneyStatus.CANCELLED, now.plus(Duration.ofDays(1))), now),
                ErrorCode.JOURNEY_NOT_BOOKABLE);
        assertCode(() -> policy.validateJourneyBookable(
                Fixtures.journey(JourneyStatus.DEPARTED, now.plus(Duration.ofDays(1))), now),
                ErrorCode.JOURNEY_NOT_BOOKABLE);
    }

    @Test
    void bookingClosesAtTheCutoff() {
        assertCode(() -> policy.validateJourneyBookable(
                Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofMinutes(20))), now),
                ErrorCode.JOURNEY_NOT_BOOKABLE);
        assertThatCode(() -> policy.validateJourneyBookable(
                Fixtures.journey(JourneyStatus.BOARDING, now.plus(Duration.ofMinutes(45))), now))
                .doesNotThrowAnyException();
    }

    @Test
    void seatsMustBelongToTheJourneysBusAndBeActive() {
        Journey journey = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofDays(1)));
        Bus otherBus = Fixtures.bus();
        BusSeat foreign = Fixtures.seat(otherBus, SeatStatus.ACTIVE);
        BusSeat blocked = Fixtures.seat(journey.getBus(), SeatStatus.BLOCKED);
        BusSeat ok = Fixtures.seat(journey.getBus(), SeatStatus.ACTIVE);

        assertCode(() -> policy.validateSeats(journey, List.of(foreign.getId()), List.of(foreign)),
                ErrorCode.SEAT_NOT_IN_BUS);
        assertCode(() -> policy.validateSeats(journey, List.of(blocked.getId()), List.of(blocked)),
                ErrorCode.SEAT_BLOCKED);
        assertCode(() -> policy.validateSeats(journey, List.of(ok.getId(), UUID.randomUUID()), List.of(ok)),
                ErrorCode.SEAT_NOT_IN_BUS);
        assertThatCode(() -> policy.validateSeats(journey, List.of(ok.getId()), List.of(ok)))
                .doesNotThrowAnyException();
    }

    private static void assertCode(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(code);
    }
}
