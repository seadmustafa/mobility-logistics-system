package com.bekotravel.busreservation.route.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.RouteNotFoundException;
import com.bekotravel.busreservation.common.response.ApiError;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.util.ConstraintViolations;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.journey.repository.JourneyRepository;
import com.bekotravel.busreservation.route.dto.RouteRequest;
import com.bekotravel.busreservation.route.dto.RouteResponse;
import com.bekotravel.busreservation.route.dto.RouteStopRequest;
import com.bekotravel.busreservation.route.dto.RouteStopResponse;
import com.bekotravel.busreservation.route.entity.Route;
import com.bekotravel.busreservation.route.entity.RouteStatus;
import com.bekotravel.busreservation.route.entity.RouteStop;
import com.bekotravel.busreservation.route.repository.RouteRepository;
import com.bekotravel.busreservation.route.repository.RouteStopRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class RouteService {

    private static final String ENTITY = "ROUTE";
    private static final String STOP_ENTITY = "ROUTE_STOP";
    private static final Set<JourneyStatus> UPCOMING = Set.of(JourneyStatus.SCHEDULED, JourneyStatus.BOARDING);

    private final RouteRepository routeRepository;
    private final RouteStopRepository stopRepository;
    private final JourneyRepository journeyRepository;
    private final AuditService auditService;
    private final Clock clock;

    public RouteService(RouteRepository routeRepository, RouteStopRepository stopRepository,
                        JourneyRepository journeyRepository, AuditService auditService, Clock clock) {
        this.routeRepository = routeRepository;
        this.stopRepository = stopRepository;
        this.journeyRepository = journeyRepository;
        this.auditService = auditService;
        this.clock = clock;
    }

    public PageResponse<RouteResponse> list(RouteStatus status, String query, Pageable pageable) {
        Specification<Route> spec = (root, q, cb) -> cb.conjunction();
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(cb.like(cb.lower(root.get("code")), like),
                    cb.like(cb.lower(root.get("name")), like), cb.like(cb.lower(root.get("origin")), like),
                    cb.like(cb.lower(root.get("destination")), like)));
        }
        return PageResponse.of(routeRepository.findAll(spec, pageable), r -> RouteResponse.from(r, r.getStops()));
    }

    public RouteResponse get(UUID id) {
        Route route = getEntity(id);
        return RouteResponse.from(route, stopRepository.findByRouteIdOrdered(id));
    }

    public List<RouteStopResponse> listStops(UUID routeId) {
        getEntity(routeId);
        return stopRepository.findByRouteIdOrdered(routeId).stream().map(RouteStopResponse::from).toList();
    }

    public Route getEntity(UUID id) {
        return routeRepository.findById(id).orElseThrow(RouteNotFoundException::new);
    }

    public Route getActiveEntity(UUID id) {
        Route route = getEntity(id);
        if (!route.isActive()) {
            throw new BusinessException(ErrorCode.ROUTE_NOT_ACTIVE);
        }
        return route;
    }

    @Transactional
    public RouteResponse create(RouteRequest request) {
        if (request.code() == null || request.code().isBlank()) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                    List.of(new ApiError.ErrorDetail("code", "NotBlank", "must not be blank")));
        }
        String code = request.code().trim().toUpperCase(Locale.ROOT);
        if (routeRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException(ErrorCode.ROUTE_CODE_ALREADY_EXISTS);
        }
        validateEndpoints(request);
        Route route = new Route();
        route.setCode(code);
        apply(route, request);
        route.setStatus(RouteStatus.ACTIVE);
        routeRepository.saveAndFlush(route);

        List<RouteStopRequest> stops = request.stops() == null ? List.of() : request.stops();
        Set<Integer> sequences = new HashSet<>();
        for (RouteStopRequest s : stops) {
            if (!sequences.add(s.sequenceNumber())) {
                throw new BusinessException(ErrorCode.ROUTE_STOP_SEQUENCE_ALREADY_EXISTS);
            }
            validateOffsets(s);
            RouteStop stop = new RouteStop();
            stop.setRoute(route);
            applyStop(stop, s);
            stopRepository.save(stop);
        }
        stopRepository.flush();
        RouteResponse response = RouteResponse.from(route, stopRepository.findByRouteIdOrdered(route.getId()));
        auditService.record(AuditAction.ROUTE_CREATED, ENTITY, route.getId(), response);
        return response;
    }

    @Transactional
    public RouteResponse update(UUID id, RouteRequest request) {
        Route route = getEntity(id);
        RouteResponse before = get(id);
        validateEndpoints(request);
        apply(route, request);
        routeRepository.flush();
        RouteResponse after = get(id);
        auditService.record(AuditAction.ROUTE_UPDATED, ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public RouteResponse changeStatus(UUID id, RouteStatus status) {
        Route route = getEntity(id);
        RouteStatus previous = route.getStatus();
        if (status == RouteStatus.INACTIVE
                && journeyRepository.existsByRouteIdAndStatusInAndDepartureTimeAfter(id, UPCOMING,
                Instant.now(clock))) {
            throw new BusinessException(ErrorCode.ROUTE_HAS_UPCOMING_JOURNEYS);
        }
        route.setStatus(status);
        routeRepository.flush();
        auditService.record(AuditAction.ROUTE_STATUS_CHANGED, ENTITY, id,
                Map.of("status", previous), Map.of("status", status));
        return get(id);
    }

    @Transactional
    public RouteStopResponse addStop(UUID routeId, RouteStopRequest request) {
        Route route = getEntity(routeId);
        validateOffsets(request);
        RouteStop stop = new RouteStop();
        stop.setRoute(route);
        applyStop(stop, request);
        try {
            stopRepository.saveAndFlush(stop);
        } catch (DataIntegrityViolationException e) {
            throw translateStopConflict(e);
        }
        RouteStopResponse response = RouteStopResponse.from(stop);
        auditService.record(AuditAction.ROUTE_STOP_CREATED, STOP_ENTITY, stop.getId(), response);
        return response;
    }

    @Transactional
    public RouteStopResponse updateStop(UUID routeId, UUID stopId, RouteStopRequest request) {
        RouteStop stop = stopRepository.findByIdAndRouteId(stopId, routeId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ROUTE_STOP_NOT_FOUND));
        RouteStopResponse before = RouteStopResponse.from(stop);
        validateOffsets(request);
        applyStop(stop, request);
        try {
            stopRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw translateStopConflict(e);
        }
        RouteStopResponse after = RouteStopResponse.from(stop);
        auditService.record(AuditAction.ROUTE_STOP_UPDATED, STOP_ENTITY, stopId, before, after);
        return after;
    }

    private static BusinessException translateStopConflict(DataIntegrityViolationException e) {
        if (ConstraintViolations.isViolationOf(e, "uq_route_stops_sequence")) {
            return new BusinessException(ErrorCode.ROUTE_STOP_SEQUENCE_ALREADY_EXISTS);
        }
        throw e;
    }

    private static void validateEndpoints(RouteRequest request) {
        if (request.origin().trim().equalsIgnoreCase(request.destination().trim())) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, List.of(new ApiError.ErrorDetail(
                    "destination", "DIFFERENT_FROM_ORIGIN", "must differ from origin")));
        }
    }

    private static void validateOffsets(RouteStopRequest s) {
        if (s.arrivalOffsetMinutes() != null && s.departureOffsetMinutes() != null
                && s.departureOffsetMinutes() < s.arrivalOffsetMinutes()) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, List.of(new ApiError.ErrorDetail(
                    "departureOffsetMinutes", "NOT_BEFORE_ARRIVAL", "must be >= arrivalOffsetMinutes")));
        }
    }

    private static void apply(Route route, RouteRequest request) {
        route.setName(request.name().trim());
        route.setOrigin(request.origin().trim());
        route.setDestination(request.destination().trim());
    }

    private static void applyStop(RouteStop stop, RouteStopRequest r) {
        stop.setStopName(r.stopName().trim());
        stop.setCity(r.city().trim());
        stop.setCountry(r.country());
        stop.setSequenceNumber(r.sequenceNumber());
        stop.setArrivalOffsetMinutes(r.arrivalOffsetMinutes());
        stop.setDepartureOffsetMinutes(r.departureOffsetMinutes());
        stop.setFare(r.fare());
    }
}
