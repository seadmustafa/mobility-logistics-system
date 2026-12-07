package com.bekotravel.busreservation.journey.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.bus.service.BusService;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.JourneyNotFoundException;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.util.DateRange;
import com.bekotravel.busreservation.journey.dto.JourneyDetailsResponse;
import com.bekotravel.busreservation.journey.dto.JourneyRequest;
import com.bekotravel.busreservation.journey.dto.JourneyResponse;
import com.bekotravel.busreservation.journey.dto.JourneySearchCriteria;
import com.bekotravel.busreservation.journey.dto.JourneySeatMapResponse;
import com.bekotravel.busreservation.journey.dto.JourneySummaryResponse;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.journey.repository.JourneyRepository;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.reservation.service.ReservationReleaseService;
import com.bekotravel.busreservation.route.entity.Route;
import com.bekotravel.busreservation.route.entity.RouteStop;
import com.bekotravel.busreservation.route.repository.RouteStopRepository;
import com.bekotravel.busreservation.route.service.RouteService;
import com.bekotravel.busreservation.store.entity.Store;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import com.bekotravel.busreservation.store.service.StoreService;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class JourneyService {

    private static final String ENTITY = "JOURNEY";

    private final JourneyRepository journeyRepository;
    private final RouteService routeService;
    private final RouteStopRepository routeStopRepository;
    private final BusService busService;
    private final StoreService storeService;
    private final StoreAccessService storeAccessService;
    private final JourneyValidationService validationService;
    private final SeatAvailabilityService seatAvailabilityService;
    private final ReservationRepository reservationRepository;
    private final ReservationSeatRepository reservationSeatRepository;
    private final ReservationReleaseService reservationReleaseService;
    private final TicketRepository ticketRepository;
    private final AuditService auditService;
    private final AppProperties.Booking booking;
    private final Clock clock;

    public JourneyService(JourneyRepository journeyRepository, RouteService routeService,
                          RouteStopRepository routeStopRepository, BusService busService, StoreService storeService,
                          StoreAccessService storeAccessService, JourneyValidationService validationService,
                          SeatAvailabilityService seatAvailabilityService,
                          ReservationRepository reservationRepository,
                          ReservationSeatRepository reservationSeatRepository,
                          ReservationReleaseService reservationReleaseService, TicketRepository ticketRepository,
                          AuditService auditService, AppProperties properties, Clock clock) {
        this.journeyRepository = journeyRepository;
        this.routeService = routeService;
        this.routeStopRepository = routeStopRepository;
        this.busService = busService;
        this.storeService = storeService;
        this.storeAccessService = storeAccessService;
        this.validationService = validationService;
        this.seatAvailabilityService = seatAvailabilityService;
        this.reservationRepository = reservationRepository;
        this.reservationSeatRepository = reservationSeatRepository;
        this.reservationReleaseService = reservationReleaseService;
        this.ticketRepository = ticketRepository;
        this.auditService = auditService;
        this.booking = properties.booking();
        this.clock = clock;
    }

    // ------------------------------------------------------------------ public queries

    /** Public search: only upcoming journeys that are SCHEDULED/BOARDING. */
    public PageResponse<JourneySummaryResponse> search(JourneySearchCriteria c, Pageable pageable) {
        Specification<Journey> spec = JourneySpecifications.statusIn(JourneyStatus.searchable())
                .and(JourneySpecifications.departsAfter(Instant.now(clock)));
        if (hasText(c.origin()) && hasText(c.destination())) {
            spec = spec.and(JourneySpecifications.servesPair(c.origin(), c.destination()));
        } else if (hasText(c.origin())) {
            spec = spec.and(JourneySpecifications.servesCity(c.origin(), true));
        } else if (hasText(c.destination())) {
            spec = spec.and(JourneySpecifications.servesCity(c.destination(), false));
        }
        if (c.date() != null) {
            DateRange day = DateRange.ofLocalDates(c.date(), c.date(), booking.businessTimezone());
            spec = spec.and(JourneySpecifications.departsBetween(day.from(), day.to()));
        }
        if (c.minimumPrice() != null || c.maximumPrice() != null) {
            if (c.minimumPrice() != null && c.maximumPrice() != null
                    && c.minimumPrice().compareTo(c.maximumPrice()) > 0) {
                throw new BusinessException(ErrorCode.INVALID_PARAMETER);
            }
            spec = spec.and(JourneySpecifications.priceBetween(c.minimumPrice(), c.maximumPrice()));
        }
        if (c.passengers() != null) {
            spec = spec.and(JourneySpecifications.hasAvailableSeats(c.passengers()));
        }
        Page<Journey> page = journeyRepository.findAll(spec, pageable);
        Map<UUID, Integer> available = seatAvailabilityService.availableSeats(page.getContent());
        Map<UUID, List<RouteStop>> stopsByRoute = hasText(c.origin()) || hasText(c.destination())
                ? stopsByRoute(page.getContent()) : Map.of();
        return PageResponse.of(page, j -> toSummary(j, available.getOrDefault(j.getId(), 0),
                stopTimes(j, stopsByRoute.getOrDefault(j.getRoute().getId(), List.of()), c.origin(),
                        c.destination())));
    }

    private Map<UUID, List<RouteStop>> stopsByRoute(List<Journey> journeys) {
        Set<UUID> routeIds = journeys.stream().map(j -> j.getRoute().getId()).collect(Collectors.toSet());
        if (routeIds.isEmpty()) {
            return Map.of();
        }
        return routeStopRepository.findByRouteIdInOrdered(routeIds).stream()
                .collect(Collectors.groupingBy(s -> s.getRoute().getId()));
    }

    /**
     * When the coach leaves the searched origin and reaches the searched destination. A line can be 34 hours
     * long, so the time at the traveller's own stop differs a lot from the departure at the first stop.
     * Either side is null when it was not searched for or the route has no time for that stop.
     */
    static StopTimes stopTimes(Journey journey, List<RouteStop> orderedStops, String origin, String destination) {
        Instant boarding = null;
        RouteStop boardingStop = null;
        int afterSequence = 0;
        if (hasText(origin)) {
            String from = normalizeCity(origin);
            for (RouteStop s : orderedStops) {
                if (normalizeCity(s.getCity()).equals(from) && s.getDepartureOffsetMinutes() != null) {
                    boarding = offset(journey.getDepartureTime(), s.getDepartureOffsetMinutes());
                    boardingStop = s;
                    afterSequence = s.getSequenceNumber();
                    break;
                }
            }
        }
        Instant dropOff = null;
        RouteStop dropOffStop = null;
        if (hasText(destination)) {
            String to = normalizeCity(destination);
            for (RouteStop s : orderedStops) {
                if (s.getSequenceNumber() > afterSequence && normalizeCity(s.getCity()).equals(to)
                        && s.getArrivalOffsetMinutes() != null) {
                    dropOff = offset(journey.getDepartureTime(), s.getArrivalOffsetMinutes());
                    dropOffStop = s;
                    break;
                }
            }
        }
        return new StopTimes(boarding, dropOff, FareCalculator.fare(journey, boardingStop, dropOffStop));
    }

    /** Times at the searched stops and the fare between them. */
    record StopTimes(Instant boarding, Instant dropOff, BigDecimal fare) {
    }

    private static String normalizeCity(String city) {
        return city == null ? "" : city.trim().toLowerCase(Locale.ROOT);
    }

    public JourneyDetailsResponse getDetails(UUID id) {
        Journey journey = journeyRepository.findWithDetailsById(id).orElseThrow(JourneyNotFoundException::new);
        Route route = journey.getRoute();
        List<RouteStop> stops = routeStopRepository.findByRouteIdOrdered(route.getId());
        List<JourneyDetailsResponse.StopInfo> stopInfos = stops.stream().map(s -> new JourneyDetailsResponse.StopInfo(
                s.getId(), s.getStopName(), s.getCity(), s.getCountry(), s.getSequenceNumber(),
                offset(journey.getDepartureTime(), s.getArrivalOffsetMinutes()),
                offset(journey.getDepartureTime(), s.getDepartureOffsetMinutes()), s.getFare())).toList();
        Bus bus = journey.getBus();
        Store store = journey.getStore();
        return new JourneyDetailsResponse(journey.getId(), journey.getStatus(), journey.getDepartureTime(),
                journey.getArrivalTime(), journey.getPrice(), journey.getCurrency(),
                new JourneyDetailsResponse.RouteInfo(route.getId(), route.getCode(), route.getName(),
                        route.getOrigin(), route.getDestination(), stopInfos),
                new JourneyDetailsResponse.BusInfo(bus.getId(), bus.getName(), bus.getType(), bus.getCapacity()),
                new JourneyDetailsResponse.StoreInfo(store.getId(), store.getCode(), store.getName(),
                        store.getCity()),
                seatAvailabilityService.activeSeatCount(bus.getId()),
                journey.getStatus().acceptsReservations() ? seatAvailabilityService.availableSeats(journey) : 0);
    }

    public JourneySeatMapResponse getSeatMap(UUID id) {
        Journey journey = journeyRepository.findWithDetailsById(id).orElseThrow(JourneyNotFoundException::new);
        return seatAvailabilityService.seatMap(journey);
    }

    // ------------------------------------------------------------------ staff queries

    /** Journeys of every status within the caller's store scope. */
    public PageResponse<JourneyResponse> listManaged(AuthenticatedUser user, UUID storeId, UUID routeId,
                                                     JourneyStatus status, LocalDate from, LocalDate to,
                                                     Pageable pageable) {
        Specification<Journey> spec = JourneySpecifications.all();
        var scope = storeAccessService.storeScope(user);
        if (scope.isPresent()) {
            Set<UUID> ids = scope.get();
            if (ids.isEmpty()) {
                return new PageResponse<>(List.of(), pageable.getPageNumber(), pageable.getPageSize(), 0, 0);
            }
            spec = spec.and(JourneySpecifications.storeIn(ids));
        }
        if (storeId != null) {
            spec = spec.and(JourneySpecifications.attributeEquals("store", storeId));
        }
        if (routeId != null) {
            spec = spec.and(JourneySpecifications.attributeEquals("route", routeId));
        }
        if (status != null) {
            spec = spec.and(JourneySpecifications.statusIn(Set.of(status)));
        }
        DateRange range = DateRange.ofLocalDates(from, to, booking.businessTimezone());
        spec = spec.and(JourneySpecifications.departsBetween(range.from(), range.to()));
        Page<Journey> page = journeyRepository.findAll(spec, pageable);
        Map<UUID, Integer> available = seatAvailabilityService.availableSeats(page.getContent());
        return PageResponse.of(page, j -> toResponse(j, available.getOrDefault(j.getId(), 0)));
    }

    public Journey getEntity(UUID id) {
        return journeyRepository.findWithDetailsById(id).orElseThrow(JourneyNotFoundException::new);
    }

    // ------------------------------------------------------------------ commands (ADMIN)

    @Transactional
    public JourneyResponse create(JourneyRequest request) {
        validationService.validateSchedule(request);
        Route route = routeService.getActiveEntity(request.routeId());
        Bus bus = busService.getEntity(request.busId());
        Store store = storeService.getActiveEntity(request.storeId());
        validationService.validateBusAssignment(bus, request, null);

        Journey journey = new Journey();
        journey.setRoute(route);
        journey.setBus(bus);
        journey.setStore(store);
        apply(journey, request);
        journey.setStatus(JourneyStatus.SCHEDULED);
        journeyRepository.saveAndFlush(journey);
        JourneyResponse response = toResponse(journey, seatAvailabilityService.availableSeats(journey));
        auditService.record(AuditAction.JOURNEY_CREATED, ENTITY, journey.getId(), response);
        return response;
    }

    /** Only SCHEDULED journeys can be edited; the bus cannot change once seats have been sold. */
    @Transactional
    public JourneyResponse update(UUID id, JourneyRequest request) {
        Journey journey = journeyRepository.findByIdForUpdate(id).orElseThrow(JourneyNotFoundException::new);
        if (journey.getStatus() != JourneyStatus.SCHEDULED) {
            throw new BusinessException(ErrorCode.JOURNEY_NOT_EDITABLE);
        }
        JourneyResponse before = toResponse(journey, seatAvailabilityService.availableSeats(journey));
        validationService.validateSchedule(request);
        boolean busChanged = !journey.getBus().getId().equals(request.busId());
        if (busChanged && !reservationSeatRepository.findActiveSeatIdsByJourneyId(id).isEmpty()) {
            throw new BusinessException(ErrorCode.JOURNEY_NOT_EDITABLE);
        }
        Bus bus = busService.getEntity(request.busId());
        validationService.validateBusAssignment(bus, request, id);
        if (!journey.getRoute().getId().equals(request.routeId())) {
            journey.setRoute(routeService.getActiveEntity(request.routeId()));
        }
        if (!journey.getStore().getId().equals(request.storeId())) {
            journey.setStore(storeService.getActiveEntity(request.storeId()));
        }
        journey.setBus(bus);
        apply(journey, request);
        journeyRepository.flush();
        JourneyResponse after = toResponse(journey, seatAvailabilityService.availableSeats(journey));
        auditService.record(AuditAction.JOURNEY_UPDATED, ENTITY, id, before, after);
        return after;
    }

    /**
     * Operational transitions. When a journey is COMPLETED, checked-in reservations become COMPLETED and
     * confirmed reservations that never checked in become NO_SHOW.
     */
    @Transactional
    public JourneyResponse changeStatus(UUID id, JourneyStatus target) {
        if (target == JourneyStatus.CANCELLED || target == JourneyStatus.SCHEDULED) {
            // Cancellation has its own endpoint/permission and cascades to reservations.
            throw new BusinessException(ErrorCode.INVALID_STATUS_TRANSITION);
        }
        Journey journey = journeyRepository.findByIdForUpdate(id).orElseThrow(JourneyNotFoundException::new);
        JourneyStatus previous = journey.getStatus();
        if (!previous.canTransitionTo(target)) {
            throw new BusinessException(ErrorCode.INVALID_STATUS_TRANSITION);
        }
        journey.setStatus(target);
        if (target == JourneyStatus.COMPLETED) {
            for (Reservation r : reservationRepository.findByJourneyIdAndStatusIn(id, ReservationStatus.active())) {
                boolean boarded = ticketRepository.findByReservationId(r.getId())
                        .map(t -> t.getTicketStatus() == TicketStatus.USED).orElse(false);
                r.setStatus(boarded ? ReservationStatus.COMPLETED : ReservationStatus.NO_SHOW);
            }
        }
        journeyRepository.flush();
        auditService.record(AuditAction.JOURNEY_STATUS_CHANGED, ENTITY, id,
                Map.of("status", previous), Map.of("status", target));
        return toResponse(journey, seatAvailabilityService.availableSeats(journey));
    }

    /** Cancels the journey and every active reservation on it (seats released, tickets cancelled). */
    @Transactional
    public JourneyResponse cancel(UUID id) {
        Journey journey = journeyRepository.findByIdForUpdate(id).orElseThrow(JourneyNotFoundException::new);
        JourneyStatus previous = journey.getStatus();
        if (!previous.canTransitionTo(JourneyStatus.CANCELLED)) {
            throw new BusinessException(ErrorCode.INVALID_STATUS_TRANSITION);
        }
        Instant now = Instant.now(clock);
        journey.setStatus(JourneyStatus.CANCELLED);
        List<Reservation> affected = reservationRepository.findByJourneyIdAndStatusIn(id,
                ReservationStatus.active());
        affected.forEach(r -> reservationReleaseService.cancelAndRelease(r, now));
        journeyRepository.flush();
        auditService.record(AuditAction.JOURNEY_CANCELLED, ENTITY, id, Map.of("status", previous),
                Map.of("status", JourneyStatus.CANCELLED, "cancelledReservations", affected.size()));
        return toResponse(journey, 0);
    }

    // ------------------------------------------------------------------ mapping

    private static void apply(Journey journey, JourneyRequest request) {
        journey.setDepartureTime(request.departureTime());
        journey.setArrivalTime(request.arrivalTime());
        journey.setPrice(request.price());
        journey.setCurrency(request.currency());
    }

    private static Instant offset(Instant departure, Integer minutes) {
        return minutes == null ? null : departure.plusSeconds(minutes * 60L);
    }

    private static JourneySummaryResponse toSummary(Journey j, int availableSeats, StopTimes times) {
        Route r = j.getRoute();
        return new JourneySummaryResponse(j.getId(), r.getId(), r.getCode(), r.getName(), r.getOrigin(),
                r.getDestination(), j.getDepartureTime(), j.getArrivalTime(), times.fare(), j.getCurrency(),
                j.getStatus(), j.getBus().getType(), j.getStore().getId(), availableSeats, times.boarding(),
                times.dropOff());
    }

    private static JourneyResponse toResponse(Journey j, int availableSeats) {
        return new JourneyResponse(j.getId(), j.getRoute().getId(), j.getRoute().getCode(), j.getBus().getId(),
                j.getBus().getRegistrationNumber(), j.getStore().getId(), j.getStore().getCode(),
                j.getDepartureTime(), j.getArrivalTime(), j.getPrice(), j.getCurrency(), j.getStatus(),
                availableSeats, j.getCreatedAt(), j.getUpdatedAt());
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
