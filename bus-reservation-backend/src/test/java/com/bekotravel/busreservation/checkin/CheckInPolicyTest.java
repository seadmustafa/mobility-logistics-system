package com.bekotravel.busreservation.checkin;

import com.bekotravel.busreservation.checkin.service.CheckInPolicy;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.support.Fixtures;
import com.bekotravel.busreservation.support.TestProperties;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CheckInPolicyTest {

    private final CheckInPolicy policy = new CheckInPolicy(TestProperties.defaults());
    private final Instant now = Instant.parse("2026-10-01T10:00:00Z");

    @Test
    void allowedWithinWindowOrWhileBoarding() {
        Journey soon = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofHours(2)));
        assertThatCode(() -> policy.assertCanCheckIn(ticket(TicketStatus.ACTIVE), confirmed(soon), soon, now))
                .doesNotThrowAnyException();
        Journey boardingLate = Fixtures.journey(JourneyStatus.BOARDING, now.minus(Duration.ofMinutes(10)));
        assertThatCode(() -> policy.assertCanCheckIn(ticket(TicketStatus.ACTIVE), confirmed(boardingLate),
                boardingLate, now)).doesNotThrowAnyException();
    }

    @Test
    void rejectedTooEarlyOrForInactiveTickets() {
        Journey later = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofDays(3)));
        expect(() -> policy.assertCanCheckIn(ticket(TicketStatus.ACTIVE), confirmed(later), later, now),
                ErrorCode.CHECKIN_NOT_ALLOWED);
        Journey soon = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofHours(2)));
        expect(() -> policy.assertCanCheckIn(ticket(TicketStatus.USED), confirmed(soon), soon, now),
                ErrorCode.ALREADY_CHECKED_IN);
        expect(() -> policy.assertCanCheckIn(ticket(TicketStatus.CANCELLED), confirmed(soon), soon, now),
                ErrorCode.TICKET_NOT_ACTIVE);
        Journey cancelled = Fixtures.journey(JourneyStatus.CANCELLED, now.plus(Duration.ofHours(2)));
        expect(() -> policy.assertCanCheckIn(ticket(TicketStatus.ACTIVE), confirmed(cancelled), cancelled, now),
                ErrorCode.CHECKIN_NOT_ALLOWED);
    }

    private static Ticket ticket(TicketStatus status) {
        Ticket t = new Ticket();
        t.setTicketStatus(status);
        return t;
    }

    private static Reservation confirmed(Journey journey) {
        return Fixtures.reservation(journey, ReservationStatus.CONFIRMED, null);
    }

    private static void expect(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(code);
    }
}
