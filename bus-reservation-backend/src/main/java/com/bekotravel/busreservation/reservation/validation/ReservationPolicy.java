package com.bekotravel.busreservation.reservation.validation;

import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.response.ApiError;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.reservation.dto.CreateReservationRequest;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Business rules for creating a reservation. Pure checks: no I/O, easy to unit test. */
@Component
public class ReservationPolicy {

    private final AppProperties.Booking booking;

    public ReservationPolicy(AppProperties properties) {
        this.booking = properties.booking();
    }

    public void validateRequestShape(CreateReservationRequest request) {
        if (request.passengers().size() != request.seatIds().size()) {
            throw new BusinessException(ErrorCode.PASSENGER_SEAT_MISMATCH);
        }
        if (request.seatIds().size() > booking.maxSeatsPerReservation()) {
            throw new BusinessException(ErrorCode.TOO_MANY_SEATS);
        }
        if (new HashSet<>(request.seatIds()).size() != request.seatIds().size()) {
            throw new BusinessException(ErrorCode.DUPLICATE_SEAT_SELECTION);
        }
    }

    /** Journey must accept reservations and depart after the booking cut-off. */
    public void validateJourneyBookable(Journey journey, Instant now) {
        if (!journey.getStatus().acceptsReservations()
                || !journey.getDepartureTime().isAfter(now.plus(booking.bookingCutoff()))) {
            throw new BusinessException(ErrorCode.JOURNEY_NOT_BOOKABLE);
        }
    }

    /** Every requested seat must exist on the journey's bus and be ACTIVE. */
    public void validateSeats(Journey journey, Collection<UUID> requestedSeatIds, List<BusSeat> seats) {
        UUID busId = journey.getBus().getId();
        Set<UUID> found = new HashSet<>();
        for (BusSeat seat : seats) {
            if (!seat.getBus().getId().equals(busId)) {
                throw seatError(ErrorCode.SEAT_NOT_IN_BUS, seat.getId());
            }
            if (!seat.isActive()) {
                throw seatError(ErrorCode.SEAT_BLOCKED, seat.getId());
            }
            found.add(seat.getId());
        }
        for (UUID requested : requestedSeatIds) {
            if (!found.contains(requested)) {
                throw seatError(ErrorCode.SEAT_NOT_IN_BUS, requested);
            }
        }
    }

    private static BusinessException seatError(ErrorCode code, UUID seatId) {
        return new BusinessException(code, List.of(new ApiError.ErrorDetail("seatIds", code.name(),
                seatId.toString())));
    }
}
