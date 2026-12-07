package com.bekotravel.busreservation.reservation;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.validation.CancellationPolicy;
import com.bekotravel.busreservation.support.Fixtures;
import com.bekotravel.busreservation.support.TestProperties;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CancellationPolicyTest {

    private final CancellationPolicy policy = new CancellationPolicy(TestProperties.defaults());
    private final Instant now = Instant.parse("2026-10-01T10:00:00Z");

    @Test
    void customerCanCancelBeforeTheDeadline() {
        Journey journey = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofHours(48)));
        Reservation r = Fixtures.reservation(journey, ReservationStatus.CONFIRMED, null);
        assertThatCode(() -> policy.assertCancellable(r, journey, false, now)).doesNotThrowAnyException();
    }

    @Test
    void customerCannotCancelAfterTheDeadlineButStaffCan() {
        Journey journey = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofHours(5)));
        Reservation r = Fixtures.reservation(journey, ReservationStatus.CONFIRMED, null);
        assertThatThrownBy(() -> policy.assertCancellable(r, journey, false, now))
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.CANCELLATION_DEADLINE_PASSED);
        assertThatCode(() -> policy.assertCancellable(r, journey, true, now)).doesNotThrowAnyException();
    }

    @Test
    void nobodyCanCancelAfterDepartureOrTwice() {
        Journey departed = Fixtures.journey(JourneyStatus.DEPARTED, now.minus(Duration.ofHours(1)));
        Reservation r = Fixtures.reservation(departed, ReservationStatus.CONFIRMED, null);
        assertThatThrownBy(() -> policy.assertCancellable(r, departed, true, now))
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.RESERVATION_NOT_CANCELLABLE);

        Journey future = Fixtures.journey(JourneyStatus.SCHEDULED, now.plus(Duration.ofDays(3)));
        Reservation cancelled = Fixtures.reservation(future, ReservationStatus.CANCELLED, null);
        assertThatThrownBy(() -> policy.assertCancellable(cancelled, future, true, now))
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.RESERVATION_NOT_CANCELLABLE);
    }
}
