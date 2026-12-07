package com.bekotravel.busreservation.journey.service;

import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.journey.config.FleetProperties;
import com.bekotravel.busreservation.journey.dto.JourneyRequest;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.journey.repository.JourneyRepository;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.UUID;

/** Scheduling rules for creating/updating journeys. */
@Service
public class JourneyValidationService {

    private static final UUID NO_JOURNEY = new UUID(0L, 0L);
    private static final Duration MAX_JOURNEY_DURATION = Duration.ofDays(3);

    private final JourneyRepository journeyRepository;
    private final SeatAvailabilityService seatAvailabilityService;
    private final FleetProperties fleet;
    private final Clock clock;

    public JourneyValidationService(JourneyRepository journeyRepository,
                                    SeatAvailabilityService seatAvailabilityService, FleetProperties fleet,
                                    Clock clock) {
        this.journeyRepository = journeyRepository;
        this.fleet = fleet;
        this.seatAvailabilityService = seatAvailabilityService;
        this.clock = clock;
    }

    public void validateSchedule(JourneyRequest request) {
        Instant now = Instant.now(clock);
        if (!request.arrivalTime().isAfter(request.departureTime())
                || !request.departureTime().isAfter(now)
                || Duration.between(request.departureTime(), request.arrivalTime()).compareTo(MAX_JOURNEY_DURATION) > 0) {
            throw new BusinessException(ErrorCode.JOURNEY_INVALID_SCHEDULE);
        }
    }

    /**
     * @param excludeJourneyId journey being updated (null on create)
     */
    public void validateBusAssignment(Bus bus, JourneyRequest request, UUID excludeJourneyId) {
        if (!bus.isOperational() || seatAvailabilityService.activeSeatCount(bus.getId()) == 0) {
            throw new BusinessException(ErrorCode.BUS_NOT_AVAILABLE);
        }
        if (fleet.allowOverlappingTrips()) {
            return; // two shuttles serve daily departures on both lines: see FleetProperties
        }
        boolean overlaps = journeyRepository.existsOverlappingForBus(bus.getId(),
                excludeJourneyId == null ? NO_JOURNEY : excludeJourneyId,
                EnumSet.of(JourneyStatus.SCHEDULED, JourneyStatus.BOARDING, JourneyStatus.DEPARTED),
                request.departureTime(), request.arrivalTime());
        if (overlaps) {
            throw new BusinessException(ErrorCode.BUS_SCHEDULE_CONFLICT);
        }
    }
}
