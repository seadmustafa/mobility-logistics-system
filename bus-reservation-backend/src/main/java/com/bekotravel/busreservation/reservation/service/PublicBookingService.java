package com.bekotravel.busreservation.reservation.service;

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
import com.bekotravel.busreservation.common.response.ApiError;
import com.bekotravel.busreservation.common.util.ConstraintViolations;
import com.bekotravel.busreservation.common.util.PhoneNumbers;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.service.FareCalculator;
import com.bekotravel.busreservation.journey.repository.JourneyRepository;
import com.bekotravel.busreservation.reservation.dto.PublicPassengerRequest;
import com.bekotravel.busreservation.reservation.dto.PublicReservationRequest;
import com.bekotravel.busreservation.reservation.dto.PublicReservationResponse;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationPassenger;
import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import com.bekotravel.busreservation.reservation.entity.ReservationSource;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.notification.ReservationNotification;
import com.bekotravel.busreservation.reservation.repository.ReservationPassengerRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.reservation.validation.HoldPolicy;
import com.bekotravel.busreservation.reservation.validation.ReservationPolicy;
import com.bekotravel.busreservation.route.entity.RouteStop;
import com.bekotravel.busreservation.route.repository.RouteStopRepository;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Website bookings without an account.
 * <p>
 * A booking becomes a PENDING reservation that holds automatically assigned seats until {@code expiresAt}.
 * It uses the same double-booking protection as staff reservations (journey row lock, availability check
 * under the lock, partial unique index). The customer confirms on WhatsApp; staff then confirm the hold
 * ({@link ReservationHoldService}), or it expires and the seats are released.
 */
@Slf4j
@Service
@Transactional(readOnly = true)
public class PublicBookingService {

    private static final String ENTITY = "RESERVATION";
    private static final String ACTIVE_SEAT_CONSTRAINT = "uq_reservation_seats_active";

    private final ReservationRepository reservationRepository;
    private final ReservationPassengerRepository passengerRepository;
    private final ReservationSeatRepository reservationSeatRepository;
    private final JourneyRepository journeyRepository;
    private final BusSeatRepository busSeatRepository;
    private final RouteStopRepository routeStopRepository;
    private final TicketRepository ticketRepository;
    private final ReservationPolicy reservationPolicy;
    private final HoldPolicy holdPolicy;
    private final ReservationNumberGenerator numberGenerator;
    private final ReservationMapper mapper;
    private final AuditService auditService;
    private final ApplicationEventPublisher events;
    private final AppProperties.Booking booking;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    public PublicBookingService(ReservationRepository reservationRepository,
                                ReservationPassengerRepository passengerRepository,
                                ReservationSeatRepository reservationSeatRepository,
                                JourneyRepository journeyRepository, BusSeatRepository busSeatRepository,
                                RouteStopRepository routeStopRepository, TicketRepository ticketRepository,
                                ReservationPolicy reservationPolicy, HoldPolicy holdPolicy,
                                ReservationNumberGenerator numberGenerator, ReservationMapper mapper,
                                AuditService auditService, ApplicationEventPublisher events,
                                AppProperties properties, JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.reservationRepository = reservationRepository;
        this.passengerRepository = passengerRepository;
        this.reservationSeatRepository = reservationSeatRepository;
        this.journeyRepository = journeyRepository;
        this.busSeatRepository = busSeatRepository;
        this.routeStopRepository = routeStopRepository;
        this.ticketRepository = ticketRepository;
        this.reservationPolicy = reservationPolicy;
        this.holdPolicy = holdPolicy;
        this.numberGenerator = numberGenerator;
        this.mapper = mapper;
        this.auditService = auditService;
        this.events = events;
        this.booking = properties.booking();
        this.clock = clock;
    }

    // ------------------------------------------------------------------ create hold

    @Transactional
    public PublicReservationResponse createHold(PublicReservationRequest request) {
        int passengerCount = request.passengers().size();
        if (passengerCount > booking.maxSeatsPerReservation()) {
            throw new BusinessException(ErrorCode.TOO_MANY_SEATS);
        }
        String phone = PhoneNumbers.normalize(request.contactPhone()).orElseThrow(() -> new BusinessException(
                ErrorCode.VALIDATION_FAILED, List.of(new ApiError.ErrorDetail("contactPhone", "PHONE",
                        "must be an international number with country code, e.g. +355 69 123 4567"))));
        Instant now = Instant.now(clock);

        // 1. Serialize all seat mutations of this journey (same lock as staff reservations).
        Journey journey = journeyRepository.findByIdForUpdate(request.journeyId())
                .orElseThrow(JourneyNotFoundException::new);
        reservationPolicy.validateJourneyBookable(journey, now);
        RouteStop boarding = resolveStop(journey, request.boardingStopId());
        RouteStop dropOff = resolveStop(journey, request.dropOffStopId());
        if (boarding != null && dropOff != null && boarding.getSequenceNumber() >= dropOff.getSequenceNumber()) {
            throw new BusinessException(ErrorCode.INVALID_STOP_SELECTION);
        }

        // 2. One phone number cannot block half a bus with unconfirmed holds.
        if (reservationRepository.countByContactPhoneAndStatus(phone, ReservationStatus.PENDING)
                >= holdPolicy.maxActiveHoldsPerPhone()) {
            throw new BusinessException(ErrorCode.TOO_MANY_ACTIVE_HOLDS);
        }

        // 3. Assign free seats under the lock: front to back, so a group sits together where possible.
        List<BusSeat> seats = pickFreeSeats(journey, passengerCount);

        // 4. Persist the hold.
        Reservation reservation = new Reservation();
        reservation.setReservationNumber(numberGenerator.nextReservationNumber());
        reservation.setJourney(journey);
        reservation.setStatus(ReservationStatus.PENDING);
        reservation.setSource(ReservationSource.WEB);
        reservation.setExpiresAt(holdPolicy.holdUntil(journey, now));
        // The fare depends on the stops: e.g. Shkodër → Brescia €60, Shkodër → Milano €70.
        reservation.setTotalAmount(FareCalculator.fare(journey, boarding, dropOff)
                .multiply(BigDecimal.valueOf(passengerCount)));
        reservation.setCurrency(journey.getCurrency());
        reservation.setContactName(request.contactName().trim());
        reservation.setContactPhone(phone);
        reservation.setContactEmail(blankToNull(request.contactEmail()));
        reservation.setNotes(blankToNull(request.notes()));
        reservation.setBoardingStop(boarding);
        reservation.setDropOffStop(dropOff);
        reservationRepository.save(reservation);

        List<ReservationSeat> assignments = new ArrayList<>();
        for (int i = 0; i < passengerCount; i++) {
            ReservationPassenger passenger = passengerRepository.save(toPassenger(reservation,
                    request.passengers().get(i)));
            ReservationSeat assignment = new ReservationSeat();
            assignment.setReservation(reservation);
            assignment.setJourney(journey);
            assignment.setSeat(seats.get(i));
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

        Map<String, Object> audit = new LinkedHashMap<>();
        audit.put("reservationNumber", reservation.getReservationNumber());
        audit.put("journeyId", journey.getId());
        audit.put("source", ReservationSource.WEB);
        audit.put("seats", seats.stream().map(BusSeat::getSeatNumber).toList());
        audit.put("expiresAt", reservation.getExpiresAt());
        auditService.record(AuditAction.RESERVATION_CREATED, ENTITY, reservation.getId(), audit);
        events.publishEvent(ReservationNotification.of(ReservationNotification.Type.HOLD_CREATED, reservation,
                passengerCount));
        log.info("Website hold {} on journey {} for {} seat(s) until {}", reservation.getReservationNumber(),
                journey.getId(), passengerCount, reservation.getExpiresAt());
        return mapper.toPublic(reservation, assignments, null, false);
    }

    private List<BusSeat> pickFreeSeats(Journey journey, int count) {
        Set<UUID> taken = reservationSeatRepository.findActiveSeatIdsByJourneyId(journey.getId());
        List<BusSeat> free = busSeatRepository.findByBusIdOrdered(journey.getBus().getId()).stream()
                .filter(BusSeat::isActive)
                .filter(seat -> !taken.contains(seat.getId()))
                .limit(count)
                .toList();
        if (free.size() < count) {
            throw new BusinessException(ErrorCode.NOT_ENOUGH_SEATS);
        }
        return free;
    }

    private RouteStop resolveStop(Journey journey, UUID stopId) {
        if (stopId == null) {
            return null;
        }
        return routeStopRepository.findByIdAndRouteId(stopId, journey.getRoute().getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_STOP_SELECTION));
    }

    private static ReservationPassenger toPassenger(Reservation reservation, PublicPassengerRequest p) {
        ReservationPassenger passenger = new ReservationPassenger();
        passenger.setReservation(reservation);
        passenger.setFirstName(p.firstName().trim());
        passenger.setLastName(p.lastName().trim());
        return passenger;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    // ------------------------------------------------------------------ lookup

    /**
     * Booking status for the visitor. The phone number acts as the secret: a wrong number answers exactly
     * like an unknown reservation number, so the endpoint does not reveal which numbers exist.
     */
    public PublicReservationResponse lookup(String reservationNumber, String phone) {
        String number = reservationNumber == null ? "" : reservationNumber.trim().toUpperCase(Locale.ROOT);
        Reservation reservation = reservationRepository.findWithDetailsByReservationNumber(number)
                .filter(r -> r.getContactPhone() != null && PhoneNumbers.sameNumber(r.getContactPhone(), phone))
                .orElseThrow(ReservationNotFoundException::new);
        List<ReservationSeat> seats = reservationSeatRepository.findByReservationIdWithDetails(reservation.getId());
        String ticketNumber = ticketRepository.findByReservationId(reservation.getId())
                .map(Ticket::getTicketNumber).orElse(null);
        boolean paid = jdbc.queryForObject("SELECT COUNT(*) FROM fiscal_receipts WHERE reservation_id = ?",
                Integer.class, reservation.getId()) > 0;
        PublicReservationResponse response = mapper.toPublic(reservation, seats, ticketNumber, paid);
        if (reservation.isHoldExpired(Instant.now(clock))) {
            // The expiry job runs every minute; never show a stale "waiting" state in the meantime.
            response = withStatus(response, ReservationStatus.EXPIRED);
        }
        return response;
    }

    private static PublicReservationResponse withStatus(PublicReservationResponse r, ReservationStatus status) {
        return new PublicReservationResponse(r.reservationNumber(), status, r.expiresAt(), r.journey(),
                r.boardingStop(), r.dropOffStop(), r.passengers(), r.totalAmount(), r.currency(), r.contactName(),
                r.contactPhone(), r.ticketNumber(), r.createdAt(), r.paid());
    }
}
