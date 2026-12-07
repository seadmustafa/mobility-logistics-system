package com.bekotravel.busreservation.journey.service;

import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.repository.BusSeatRepository;
import com.bekotravel.busreservation.journey.dto.JourneySeatMapResponse;
import com.bekotravel.busreservation.journey.dto.JourneySeatResponse;
import com.bekotravel.busreservation.journey.dto.SeatAvailability;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Computes seat availability from the database. This is informational only: the authoritative check
 * happens transactionally inside reservation creation (journey row lock + partial unique index).
 */
@Service
@Transactional(readOnly = true)
public class SeatAvailabilityService {

    private final BusSeatRepository seatRepository;
    private final ReservationSeatRepository reservationSeatRepository;

    public SeatAvailabilityService(BusSeatRepository seatRepository,
                                   ReservationSeatRepository reservationSeatRepository) {
        this.seatRepository = seatRepository;
        this.reservationSeatRepository = reservationSeatRepository;
    }

    public JourneySeatMapResponse seatMap(Journey journey) {
        List<BusSeat> seats = seatRepository.findByBusIdOrdered(journey.getBus().getId());
        Set<UUID> taken = reservationSeatRepository.findActiveSeatIdsByJourneyId(journey.getId());
        boolean bookable = journey.getStatus().acceptsReservations();
        int available = 0;
        int rows = 0;
        int columns = 0;
        List<JourneySeatResponse> result = new java.util.ArrayList<>(seats.size());
        for (BusSeat seat : seats) {
            SeatAvailability status;
            if (!seat.isActive()) {
                status = SeatAvailability.BLOCKED;
            } else if (taken.contains(seat.getId())) {
                status = SeatAvailability.RESERVED;
            } else if (!bookable) {
                status = SeatAvailability.BLOCKED;
            } else {
                status = SeatAvailability.AVAILABLE;
                available++;
            }
            rows = Math.max(rows, seat.getRowNumber());
            columns = Math.max(columns, seat.getColumnNumber());
            result.add(new JourneySeatResponse(seat.getId(), seat.getSeatNumber(), seat.getRowNumber(),
                    seat.getColumnNumber(), seat.getPosition(), status));
        }
        return new JourneySeatMapResponse(journey.getId(), rows, columns, available, result);
    }

    public int availableSeats(Journey journey) {
        return availableSeats(List.of(journey)).getOrDefault(journey.getId(), 0);
    }

    /** Available seat count per journey id, computed with two grouped queries (no N+1). */
    public Map<UUID, Integer> availableSeats(Collection<Journey> journeys) {
        if (journeys.isEmpty()) {
            return Map.of();
        }
        Set<UUID> busIds = new java.util.HashSet<>();
        Set<UUID> journeyIds = new java.util.HashSet<>();
        journeys.forEach(j -> {
            busIds.add(j.getBus().getId());
            journeyIds.add(j.getId());
        });
        Map<UUID, Long> activeSeatsPerBus = toMap(seatRepository.countActiveByBusIds(busIds));
        Map<UUID, Long> takenPerJourney = toMap(reservationSeatRepository.countActiveByJourneyIds(journeyIds));
        Map<UUID, Integer> result = new HashMap<>();
        for (Journey j : journeys) {
            long total = activeSeatsPerBus.getOrDefault(j.getBus().getId(), 0L);
            long taken = takenPerJourney.getOrDefault(j.getId(), 0L);
            result.put(j.getId(), (int) Math.max(0, total - taken));
        }
        return result;
    }

    public int activeSeatCount(UUID busId) {
        return toMap(seatRepository.countActiveByBusIds(List.of(busId))).getOrDefault(busId, 0L).intValue();
    }

    private static Map<UUID, Long> toMap(List<Object[]> rows) {
        Map<UUID, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            map.put((UUID) row[0], ((Number) row[1]).longValue());
        }
        return map;
    }
}
