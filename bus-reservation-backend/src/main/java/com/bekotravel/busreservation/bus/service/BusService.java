package com.bekotravel.busreservation.bus.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.bus.dto.BusRequest;
import com.bekotravel.busreservation.bus.dto.BusResponse;
import com.bekotravel.busreservation.bus.dto.SeatLayoutRequest;
import com.bekotravel.busreservation.bus.dto.SeatRequest;
import com.bekotravel.busreservation.bus.dto.SeatResponse;
import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.entity.BusStatus;
import com.bekotravel.busreservation.bus.entity.SeatLayoutPreset;
import com.bekotravel.busreservation.bus.entity.SeatPosition;
import com.bekotravel.busreservation.bus.entity.SeatStatus;
import com.bekotravel.busreservation.bus.repository.BusRepository;
import com.bekotravel.busreservation.bus.repository.BusSeatRepository;
import com.bekotravel.busreservation.common.exception.BusNotFoundException;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.util.ConstraintViolations;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.journey.repository.JourneyRepository;
import com.bekotravel.busreservation.store.entity.Store;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import com.bekotravel.busreservation.store.service.StoreService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class BusService {

    private static final String ENTITY = "BUS";
    private static final String SEAT_ENTITY = "BUS_SEAT";
    private static final Set<JourneyStatus> UPCOMING = Set.of(JourneyStatus.SCHEDULED, JourneyStatus.BOARDING);

    private final BusRepository busRepository;
    private final BusSeatRepository seatRepository;
    private final JourneyRepository journeyRepository;
    private final StoreService storeService;
    private final StoreAccessService storeAccessService;
    private final AuditService auditService;
    private final Clock clock;

    public BusService(BusRepository busRepository, BusSeatRepository seatRepository,
                      JourneyRepository journeyRepository, StoreService storeService,
                      StoreAccessService storeAccessService, AuditService auditService, Clock clock) {
        this.busRepository = busRepository;
        this.seatRepository = seatRepository;
        this.journeyRepository = journeyRepository;
        this.storeService = storeService;
        this.storeAccessService = storeAccessService;
        this.auditService = auditService;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ queries

    public PageResponse<BusResponse> list(AuthenticatedUser user, BusStatus status, UUID storeId, String query,
                                          Pageable pageable) {
        Specification<Bus> spec = (root, q, cb) -> cb.conjunction();
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (storeId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("store").get("id"), storeId));
        }
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(root.get("registrationNumber")), like)));
        }
        var scope = storeAccessService.storeScope(user);
        if (scope.isPresent()) {
            Set<UUID> ids = scope.get();
            if (ids.isEmpty()) {
                return new PageResponse<>(List.of(), pageable.getPageNumber(), pageable.getPageSize(), 0, 0);
            }
            spec = spec.and((root, q, cb) -> root.get("store").get("id").in(ids));
        }
        return PageResponse.of(busRepository.findAll(spec, pageable), this::toResponse);
    }

    public BusResponse get(AuthenticatedUser user, UUID id) {
        Bus bus = getAccessible(user, id);
        return toResponse(bus);
    }

    public List<SeatResponse> listSeats(AuthenticatedUser user, UUID busId) {
        getAccessible(user, busId);
        return seatRepository.findByBusIdOrdered(busId).stream().map(SeatResponse::from).toList();
    }

    public Bus getEntity(UUID id) {
        return busRepository.findWithStoreById(id).orElseThrow(BusNotFoundException::new);
    }

    private Bus getAccessible(AuthenticatedUser user, UUID id) {
        Bus bus = getEntity(id);
        storeAccessService.assertCanAccessStore(user, bus.getStore().getId());
        return bus;
    }

    // ------------------------------------------------------------------ bus commands (ADMIN)

    @Transactional
    public BusResponse create(BusRequest request) {
        String registration = normalizeRegistration(request.registrationNumber());
        if (busRepository.existsByRegistrationNumberIgnoreCase(registration)) {
            throw new BusinessException(ErrorCode.BUS_REGISTRATION_ALREADY_EXISTS);
        }
        Store store = storeService.getActiveEntity(request.storeId());
        Bus bus = new Bus();
        bus.setRegistrationNumber(registration);
        bus.setName(request.name().trim());
        bus.setType(request.type());
        bus.setCapacity(request.capacity());
        bus.setStore(store);
        bus.setStatus(BusStatus.ACTIVE);
        busRepository.saveAndFlush(bus);

        List<BusSeat> seats = request.layoutPreset() != null ? presetLayout(bus, request.layoutPreset())
                : request.layout() != null ? generateLayout(bus, request.layout())
                : List.of();
        if (!seats.isEmpty()) {
            // Capacity is the number of seats that can be sold; BLOCKED seats (e.g. luggage) do not count.
            if (seats.stream().filter(BusSeat::isActive).count() > bus.getCapacity()) {
                throw new BusinessException(ErrorCode.BUS_CAPACITY_EXCEEDED);
            }
            seatRepository.saveAll(seats);
            seatRepository.flush();
        }
        BusResponse response = toResponse(bus);
        auditService.record(AuditAction.BUS_CREATED, ENTITY, bus.getId(), response);
        return response;
    }

    @Transactional
    public BusResponse update(UUID id, BusRequest request) {
        Bus bus = getEntity(id);
        BusResponse before = toResponse(bus);
        String registration = normalizeRegistration(request.registrationNumber());
        if (busRepository.existsByRegistrationNumberIgnoreCaseAndIdNot(registration, id)) {
            throw new BusinessException(ErrorCode.BUS_REGISTRATION_ALREADY_EXISTS);
        }
        if (request.capacity() < activeSeats(id)) {
            throw new BusinessException(ErrorCode.BUS_CAPACITY_EXCEEDED);
        }
        if (!bus.getStore().getId().equals(request.storeId())) {
            bus.setStore(storeService.getActiveEntity(request.storeId()));
        }
        bus.setRegistrationNumber(registration);
        bus.setName(request.name().trim());
        bus.setType(request.type());
        bus.setCapacity(request.capacity());
        busRepository.flush();
        BusResponse after = toResponse(bus);
        auditService.record(AuditAction.BUS_UPDATED, ENTITY, id, before, after);
        return after;
    }

    /** Soft lifecycle management: buses are never hard-deleted because journeys reference them. */
    @Transactional
    public BusResponse changeStatus(UUID id, BusStatus status) {
        Bus bus = getEntity(id);
        BusStatus previous = bus.getStatus();
        if (status != BusStatus.ACTIVE
                && journeyRepository.existsByBusIdAndStatusInAndArrivalTimeAfter(id, UPCOMING, Instant.now(clock))) {
            throw new BusinessException(ErrorCode.BUS_HAS_UPCOMING_JOURNEYS);
        }
        bus.setStatus(status);
        busRepository.flush();
        auditService.record(AuditAction.BUS_STATUS_CHANGED, ENTITY, id,
                Map.of("status", previous), Map.of("status", status));
        return toResponse(bus);
    }

    // ------------------------------------------------------------------ seat commands (ADMIN)

    @Transactional
    public List<SeatResponse> addSeats(UUID busId, List<SeatRequest> requests) {
        Bus bus = getEntity(busId);
        long added = requests.stream().filter(r -> r.status() == null || r.status() == SeatStatus.ACTIVE).count();
        if (activeSeats(busId) + added > bus.getCapacity()) {
            throw new BusinessException(ErrorCode.BUS_CAPACITY_EXCEEDED);
        }
        Set<String> numbers = new HashSet<>();
        for (SeatRequest r : requests) {
            if (!numbers.add(r.seatNumber().toUpperCase(Locale.ROOT))) {
                throw new BusinessException(ErrorCode.SEAT_NUMBER_ALREADY_EXISTS);
            }
        }
        List<BusSeat> seats = requests.stream().map(r -> {
            BusSeat seat = new BusSeat();
            seat.setBus(bus);
            applySeat(seat, r);
            return seat;
        }).toList();
        try {
            seatRepository.saveAll(seats);
            seatRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw translateSeatConflict(e);
        }
        auditService.record(AuditAction.BUS_SEAT_CREATED, SEAT_ENTITY, busId,
                Map.of("seatNumbers", seats.stream().map(BusSeat::getSeatNumber).toList()));
        return seats.stream().map(SeatResponse::from).toList();
    }

    @Transactional
    public SeatResponse updateSeat(UUID busId, UUID seatId, SeatRequest request) {
        BusSeat seat = seatRepository.findByIdAndBusId(seatId, busId)
                .orElseThrow(() -> new BusinessException(ErrorCode.SEAT_NOT_FOUND));
        SeatResponse before = SeatResponse.from(seat);
        boolean activating = !seat.isActive() && (request.status() == null || request.status() == SeatStatus.ACTIVE);
        if (activating && activeSeats(busId) + 1 > seat.getBus().getCapacity()) {
            throw new BusinessException(ErrorCode.BUS_CAPACITY_EXCEEDED);
        }
        applySeat(seat, request);
        try {
            seatRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw translateSeatConflict(e);
        }
        SeatResponse after = SeatResponse.from(seat);
        auditService.record(AuditAction.BUS_SEAT_UPDATED, SEAT_ENTITY, seatId, before, after);
        return after;
    }

    // ------------------------------------------------------------------ helpers

    private static void applySeat(BusSeat seat, SeatRequest r) {
        seat.setSeatNumber(r.seatNumber().trim().toUpperCase(Locale.ROOT));
        seat.setRowNumber(r.rowNumber());
        seat.setColumnNumber(r.columnNumber());
        seat.setPosition(r.position());
        seat.setStatus(r.status() == null ? SeatStatus.ACTIVE : r.status());
    }

    private static BusinessException translateSeatConflict(DataIntegrityViolationException e) {
        if (ConstraintViolations.isViolationOf(e, "uq_bus_seats_number")
                || ConstraintViolations.isViolationOf(e, "uq_bus_seats_coordinates")) {
            return new BusinessException(ErrorCode.SEAT_NUMBER_ALREADY_EXISTS);
        }
        throw e;
    }

    /** Generates a regular grid; seat numbers like 1A, 1B, ... Window/aisle positions are derived. */
    static List<BusSeat> generateLayout(Bus bus, SeatLayoutRequest layout) {
        List<BusSeat> seats = new ArrayList<>();
        int columns = layout.columns();
        Integer aisle = layout.aisleAfterColumn();
        for (int row = 1; row <= layout.rows(); row++) {
            for (int col = 1; col <= columns; col++) {
                BusSeat seat = new BusSeat();
                seat.setBus(bus);
                seat.setRowNumber(row);
                seat.setColumnNumber(col);
                seat.setSeatNumber(row + String.valueOf((char) ('A' + col - 1)));
                seat.setStatus(SeatStatus.ACTIVE);
                seat.setPosition(positionOf(col, columns, aisle));
                seats.add(seat);
            }
        }
        return seats;
    }

    /** The seats of a known vehicle; see {@link SeatLayoutPreset}. */
    static List<BusSeat> presetLayout(Bus bus, SeatLayoutPreset preset) {
        return switch (preset) {
            case SPRINTER_TRANSFER_45 -> sprinterTransfer45(bus);
        };
    }

    private static List<BusSeat> sprinterTransfer45(Bus bus) {
        List<BusSeat> seats = new ArrayList<>();
        seats.add(presetSeat(bus, 1, 1, 4, SeatPosition.WINDOW));      // cab, next to the driver
        seats.add(presetSeat(bus, 2, 2, 1, SeatPosition.WINDOW));      // row 2: the door is at column 4
        seats.add(presetSeat(bus, 3, 2, 2, SeatPosition.AISLE));
        int number = 4;
        for (int row = 3; row <= 7; row++) {
            seats.add(presetSeat(bus, number++, row, 1, SeatPosition.WINDOW));
            seats.add(presetSeat(bus, number++, row, 2, SeatPosition.AISLE));
            seats.add(presetSeat(bus, number++, row, 4, SeatPosition.WINDOW));
        }
        seats.add(presetSeat(bus, number++, 8, 1, SeatPosition.WINDOW)); // back row, four across
        seats.add(presetSeat(bus, number++, 8, 2, SeatPosition.MIDDLE));
        seats.add(presetSeat(bus, number++, 8, 3, SeatPosition.MIDDLE));
        seats.add(presetSeat(bus, number, 8, 4, SeatPosition.WINDOW));
        return seats;
    }

    /** Seats 18-22 (the last single and the back row) carry luggage. */
    private static BusSeat presetSeat(Bus bus, int number, int row, int column, SeatPosition position) {
        BusSeat seat = new BusSeat();
        seat.setBus(bus);
        seat.setSeatNumber(String.valueOf(number));
        seat.setRowNumber(row);
        seat.setColumnNumber(column);
        seat.setPosition(position);
        seat.setStatus(number >= 18 ? SeatStatus.BLOCKED : SeatStatus.ACTIVE);
        return seat;
    }

    private long activeSeats(UUID busId) {
        return seatRepository.countByBusIdAndStatus(busId, SeatStatus.ACTIVE);
    }

    static SeatPosition positionOf(int col, int columns, Integer aisleAfterColumn) {
        if (col == 1 || col == columns) {
            return SeatPosition.WINDOW;
        }
        if (aisleAfterColumn != null && (col == aisleAfterColumn || col == aisleAfterColumn + 1)) {
            return SeatPosition.AISLE;
        }
        return SeatPosition.MIDDLE;
    }

    private static String normalizeRegistration(String registration) {
        return registration.trim().toUpperCase(Locale.ROOT);
    }

    private BusResponse toResponse(Bus bus) {
        return BusResponse.from(bus, seatRepository.countByBusId(bus.getId()));
    }
}
