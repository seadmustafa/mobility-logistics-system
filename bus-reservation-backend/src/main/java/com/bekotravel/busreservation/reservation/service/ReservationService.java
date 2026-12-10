package com.bekotravel.busreservation.reservation.service;

import com.bekotravel.busreservation.route.repository.RouteStopRepository;
import com.bekotravel.busreservation.route.entity.RouteStop;
import com.bekotravel.busreservation.pricing.CargoPricing;
import com.bekotravel.busreservation.journey.service.FareCalculator;
import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.repository.BusSeatRepository;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.JourneyNotFoundException;
import com.bekotravel.busreservation.common.exception.ReservationNotFoundException;
import com.bekotravel.busreservation.common.exception.SeatAlreadyReservedException;
import com.bekotravel.busreservation.common.exception.UserNotFoundException;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.util.ConstraintViolations;
import com.bekotravel.busreservation.common.util.DateRange;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.repository.JourneyRepository;
import com.bekotravel.busreservation.reservation.dto.CreateReservationRequest;
import com.bekotravel.busreservation.reservation.dto.PassengerRequest;
import com.bekotravel.busreservation.reservation.dto.ReservationFilter;
import com.bekotravel.busreservation.reservation.dto.ReservationResponse;
import com.bekotravel.busreservation.reservation.dto.ReservationSummaryResponse;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationPassenger;
import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import com.bekotravel.busreservation.reservation.entity.ReservationSource;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.repository.ReservationPassengerRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.reservation.validation.CancellationPolicy;
import com.bekotravel.busreservation.reservation.validation.ReservationAccessPolicy;
import com.bekotravel.busreservation.reservation.validation.ReservationPolicy;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import com.bekotravel.busreservation.ticket.service.TicketService;
import com.bekotravel.busreservation.user.entity.User;
import com.bekotravel.busreservation.user.entity.UserStatus;
import com.bekotravel.busreservation.user.repository.UserRepository;
import jakarta.persistence.criteria.Join;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Reservation use cases.
 *
 * <h2>Double-booking protection</h2>
 * <ol>
 *   <li>The journey row is locked with {@code SELECT ... FOR UPDATE}; every reservation, cancellation and
 *       journey status change for that journey is serialized behind this lock.</li>
 *   <li>Seat availability is checked <em>after</em> acquiring the lock, so the check cannot be stale.</li>
 *   <li>The partial unique index {@code uq_reservation_seats_active (journey_id, seat_id) WHERE released_at IS
 *       NULL} is the final guarantee; a violation is translated to 409 SEAT_ALREADY_RESERVED.</li>
 * </ol>
 */
@Slf4j
@Service
@Transactional(readOnly = true)
public class ReservationService {

    private static final String ENTITY = "RESERVATION";
    private static final String ACTIVE_SEAT_CONSTRAINT = "uq_reservation_seats_active";

    private final ReservationRepository reservationRepository;
    private final ReservationPassengerRepository passengerRepository;
    private final ReservationSeatRepository reservationSeatRepository;
    private final JourneyRepository journeyRepository;
    private final BusSeatRepository busSeatRepository;
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;
    private final TicketService ticketService;
    private final ReservationPolicy reservationPolicy;
    private final CancellationPolicy cancellationPolicy;
    private final ReservationAccessPolicy accessPolicy;
    private final ReservationReleaseService releaseService;
    private final ReservationNumberGenerator numberGenerator;
    private final StoreAccessService storeAccessService;
    private final ReservationMapper mapper;
    private final AuditService auditService;
    private final RouteStopRepository routeStopRepository;
    private final CargoPricing cargoPricing;
    private final AppProperties.Booking booking;
    private final Clock clock;

    public ReservationService(ReservationRepository reservationRepository,
                              ReservationPassengerRepository passengerRepository,
                              ReservationSeatRepository reservationSeatRepository,
                              JourneyRepository journeyRepository, BusSeatRepository busSeatRepository,
                              UserRepository userRepository, TicketRepository ticketRepository,
                              TicketService ticketService, ReservationPolicy reservationPolicy,
                              CancellationPolicy cancellationPolicy, ReservationAccessPolicy accessPolicy,
                              ReservationReleaseService releaseService, ReservationNumberGenerator numberGenerator,
                              StoreAccessService storeAccessService, ReservationMapper mapper,
                              AuditService auditService, RouteStopRepository routeStopRepository,
                              CargoPricing cargoPricing, AppProperties properties, Clock clock) {
        this.routeStopRepository = routeStopRepository;
        this.cargoPricing = cargoPricing;
        this.reservationRepository = reservationRepository;
        this.passengerRepository = passengerRepository;
        this.reservationSeatRepository = reservationSeatRepository;
        this.journeyRepository = journeyRepository;
        this.busSeatRepository = busSeatRepository;
        this.userRepository = userRepository;
        this.ticketRepository = ticketRepository;
        this.ticketService = ticketService;
        this.reservationPolicy = reservationPolicy;
        this.cancellationPolicy = cancellationPolicy;
        this.accessPolicy = accessPolicy;
        this.releaseService = releaseService;
        this.numberGenerator = numberGenerator;
        this.storeAccessService = storeAccessService;
        this.mapper = mapper;
        this.auditService = auditService;
        this.booking = properties.booking();
        this.clock = clock;
    }

    // ------------------------------------------------------------------ create

    @Transactional
    public ReservationResponse create(AuthenticatedUser actor, CreateReservationRequest request) {
        reservationPolicy.validateRequestShape(request);
        Instant now = Instant.now(clock);

        // 1. Serialize all seat mutations of this journey.
        Journey journey = journeyRepository.findByIdForUpdate(request.journeyId())
                .orElseThrow(JourneyNotFoundException::new);
        reservationPolicy.validateJourneyBookable(journey, now);

        // 2. Who is the reservation for? Never trust a client-provided identity for customers.
        User owner = resolveOwner(actor, journey, request.customerUserId());

        // 3. Seats must belong to the bus and be active.
        List<BusSeat> seats = busSeatRepository.findAllByIdIn(request.seatIds());
        reservationPolicy.validateSeats(journey, request.seatIds(), seats);

        // 4. Availability check under the journey lock.
        List<String> taken = reservationSeatRepository.findTakenSeatNumbers(journey.getId(), request.seatIds());
        if (!taken.isEmpty()) {
            throw new SeatAlreadyReservedException(taken);
        }

        // 5. Persist reservation, passengers, seat assignments and ticket.
        Reservation reservation = new Reservation();
        reservation.setReservationNumber(numberGenerator.nextReservationNumber());
        reservation.setUser(owner);
        reservation.setJourney(journey);
        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservation.setSource(actor.isAdmin() || actor.isStoreManager() ? ReservationSource.STAFF
                : ReservationSource.CUSTOMER);
        // Each passenger travels between their own stops (a family member may go further) and pays that fare,
        // plus their extra luggage by the kilo at the line's rate.
        List<PassengerPlan> plans = request.passengers().stream().map(p -> plan(journey, p)).toList();
        reservation.setTotalAmount(plans.stream().map(PassengerPlan::total).reduce(BigDecimal.ZERO, BigDecimal::add));
        reservation.setCurrency(journey.getCurrency());
        // The reservation's own stops when everyone travels the same way (the website, the ticket header).
        if (plans.stream().map(PassengerPlan::boarding).distinct().count() == 1) {
            reservation.setBoardingStop(plans.get(0).boarding());
        }
        if (plans.stream().map(PassengerPlan::dropOff).distinct().count() == 1) {
            reservation.setDropOffStop(plans.get(0).dropOff());
        }
        reservation.setCreatedBy(actor.id());
        reservation.setConfirmedAt(now);
        reservation.setConfirmedBy(actor.id());
        reservationRepository.save(reservation);

        Map<UUID, BusSeat> seatsById = new java.util.HashMap<>();
        seats.forEach(s -> seatsById.put(s.getId(), s));
        List<ReservationSeat> assignments = new ArrayList<>();
        for (int i = 0; i < request.passengers().size(); i++) {
            ReservationPassenger passenger = toPassenger(reservation, request.passengers().get(i));
            PassengerPlan plan = plans.get(i);
            passenger.setBoardingStop(plan.boarding());
            passenger.setDropOffStop(plan.dropOff());
            passenger.setFare(plan.fare());
            passenger.setExtraLuggageKg(plan.luggageKg());
            passenger.setLuggageFee(plan.luggageFee());
            passenger = passengerRepository.save(passenger);
            ReservationSeat assignment = new ReservationSeat();
            assignment.setReservation(reservation);
            assignment.setJourney(journey);
            assignment.setSeat(seatsById.get(request.seatIds().get(i)));
            assignment.setPassenger(passenger);
            assignments.add(assignment);
        }
        try {
            reservationSeatRepository.saveAll(assignments);
            reservationSeatRepository.flush();
        } catch (DataIntegrityViolationException e) {
            if (ConstraintViolations.isViolationOf(e, ACTIVE_SEAT_CONSTRAINT)) {
                log.info("Seat conflict on journey {} caught by unique index", journey.getId());
                throw new SeatAlreadyReservedException();
            }
            throw e;
        }
        Ticket ticket = ticketService.issue(reservation);

        ReservationResponse response = mapper.toResponse(reservation, assignments, ticket.getTicketNumber());
        auditService.record(AuditAction.RESERVATION_CREATED, ENTITY, reservation.getId(), Map.of(
                "reservationNumber", reservation.getReservationNumber(), "journeyId", journey.getId(),
                "seatIds", request.seatIds(), "totalAmount", reservation.getTotalAmount(),
                "onBehalfOf", owner == null ? "WALK_IN" : owner.getId().toString()));
        log.info("Reservation {} created on journey {} for {} seat(s)", reservation.getReservationNumber(),
                journey.getId(), assignments.size());
        return response;
    }

    private User resolveOwner(AuthenticatedUser actor, Journey journey, UUID customerUserId) {
        boolean staff = actor.isAdmin() || actor.isStoreManager();
        if (!staff) {
            if (customerUserId != null && !customerUserId.equals(actor.id())) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED);
            }
            return userRepository.findById(actor.id()).orElseThrow(UserNotFoundException::new);
        }
        storeAccessService.assertCanAccessStore(actor, journey.getStore().getId());
        if (customerUserId == null) {
            return null;
        }
        User customer = userRepository.findById(customerUserId).orElseThrow(UserNotFoundException::new);
        if (customer.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessException(ErrorCode.USER_INACTIVE);
        }
        return customer;
    }

    /** A passenger's stops, fare and extra luggage, priced before anything is saved. */
    private record PassengerPlan(RouteStop boarding, RouteStop dropOff, BigDecimal fare, BigDecimal luggageKg,
                                 BigDecimal luggageFee) {
        BigDecimal total() {
            return fare.add(luggageFee);
        }
    }

    private PassengerPlan plan(Journey journey, PassengerRequest p) {
        RouteStop boarding = resolveStop(journey, p.boardingStopId());
        RouteStop dropOff = resolveStop(journey, p.dropOffStopId());
        if (boarding != null && dropOff != null && boarding.getSequenceNumber() >= dropOff.getSequenceNumber()) {
            throw new BusinessException(ErrorCode.INVALID_STOP_SELECTION);
        }
        BigDecimal fare = FareCalculator.fare(journey, boarding, dropOff);
        BigDecimal kg = p.extraLuggageKg() == null ? BigDecimal.ZERO : p.extraLuggageKg();
        BigDecimal fee = BigDecimal.ZERO.setScale(2);
        if (kg.signum() > 0) {
            List<RouteStop> stops = routeStopRepository.findByRouteIdOrdered(journey.getRoute().getId());
            RouteStop first = boarding != null ? boarding : stops.get(0);
            RouteStop last = dropOff != null ? dropOff : stops.get(stops.size() - 1);
            fee = cargoPricing.price(CargoPricing.lineOf(first.getCountry(), last.getCountry()), kg);
        }
        return new PassengerPlan(boarding, dropOff, fare, kg, fee);
    }

    private RouteStop resolveStop(Journey journey, UUID stopId) {
        if (stopId == null) {
            return null;
        }
        return routeStopRepository.findByIdAndRouteId(stopId, journey.getRoute().getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_STOP_SELECTION));
    }

    private static ReservationPassenger toPassenger(Reservation reservation, PassengerRequest p) {
        ReservationPassenger passenger = new ReservationPassenger();
        passenger.setReservation(reservation);
        passenger.setFirstName(p.firstName().trim());
        passenger.setLastName(p.lastName().trim());
        passenger.setEmail(p.email());
        passenger.setPhone(p.phone());
        passenger.setDateOfBirth(p.dateOfBirth());
        passenger.setPassportNumber(p.passportNumber() == null || p.passportNumber().isBlank() ? null
                : p.passportNumber().trim().toUpperCase(java.util.Locale.ROOT));
        return passenger;
    }

    // ------------------------------------------------------------------ cancel

    @Transactional
    public ReservationResponse cancel(AuthenticatedUser actor, UUID reservationId) {
        // Lock order: journey first (same as creation) to avoid deadlocks.
        UUID journeyId = reservationRepository.findJourneyIdById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        Journey journey = journeyRepository.findByIdForUpdate(journeyId).orElseThrow(JourneyNotFoundException::new);
        Reservation reservation = reservationRepository.findWithDetailsById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        boolean staff = accessPolicy.assertCanCancel(actor, reservation);
        Instant now = Instant.now(clock);
        cancellationPolicy.assertCancellable(reservation, journey, staff, now);

        ReservationStatus previous = reservation.getStatus();
        releaseService.cancelAndRelease(reservation, now);
        reservationRepository.flush();
        auditService.record(AuditAction.RESERVATION_CANCELLED, ENTITY, reservationId,
                Map.of("status", previous), Map.of("status", ReservationStatus.CANCELLED, "byStaff", staff));
        log.info("Reservation {} cancelled", reservation.getReservationNumber());
        return toResponse(reservation);
    }

    // ------------------------------------------------------------------ queries

    public ReservationResponse get(AuthenticatedUser actor, UUID reservationId) {
        Reservation reservation = reservationRepository.findWithDetailsById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        accessPolicy.assertCanView(actor, reservation);
        return toResponse(reservation);
    }

    /** USER: own reservations; STORE_MANAGER: reservations of their stores; ADMIN: all. */
    public PageResponse<ReservationSummaryResponse> list(AuthenticatedUser actor, ReservationFilter filter,
                                                         Pageable pageable) {
        Specification<Reservation> spec = (root, q, cb) -> cb.conjunction();
        if (actor.isAdmin()) {
            // unrestricted
        } else if (actor.isStoreManager()) {
            Set<UUID> storeIds = storeAccessService.assignedStoreIds(actor.id());
            if (storeIds.isEmpty()) {
                return new PageResponse<>(List.of(), pageable.getPageNumber(), pageable.getPageSize(), 0, 0);
            }
            spec = spec.and((root, q, cb) -> root.get("journey").get("store").get("id").in(storeIds));
        } else {
            UUID self = actor.id();
            spec = spec.and((root, q, cb) -> cb.equal(root.get("user").get("id"), self));
        }
        if (filter.status() != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), filter.status()));
        }
        if (filter.journeyId() != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("journey").get("id"), filter.journeyId()));
        }
        if (filter.storeId() != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("journey").get("store").get("id"), filter.storeId()));
        }
        if (filter.reservationNumber() != null && !filter.reservationNumber().isBlank()) {
            String number = filter.reservationNumber().trim().toUpperCase(Locale.ROOT);
            spec = spec.and((root, q, cb) -> cb.equal(root.get("reservationNumber"), number));
        }
        if (filter.date() != null) {
            DateRange day = DateRange.ofLocalDates(filter.date(), filter.date(), booking.businessTimezone());
            spec = spec.and((root, q, cb) -> {
                Join<Object, Object> journey = root.join("journey");
                return cb.and(cb.greaterThanOrEqualTo(journey.get("departureTime"), day.from()),
                        cb.lessThan(journey.get("departureTime"), day.to()));
            });
        }
        return PageResponse.of(reservationRepository.findAll(spec, pageable), mapper::toSummary);
    }

    private ReservationResponse toResponse(Reservation reservation) {
        List<ReservationSeat> seats = reservationSeatRepository.findByReservationIdWithDetails(reservation.getId());
        String ticketNumber = ticketRepository.findByReservationId(reservation.getId())
                .map(Ticket::getTicketNumber).orElse(null);
        return mapper.toResponse(reservation, seats, ticketNumber);
    }
}
