package com.bekotravel.busreservation.reservation.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.JourneyNotFoundException;
import com.bekotravel.busreservation.common.exception.ReservationNotFoundException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.repository.JourneyRepository;
import com.bekotravel.busreservation.reservation.dto.ReservationResponse;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.notification.ReservationNotification;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.reservation.validation.HoldPolicy;
import com.bekotravel.busreservation.reservation.validation.ReservationAccessPolicy;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.service.TicketService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Lifecycle of website holds after creation: staff confirm or extend them, and unconfirmed holds expire.
 * Every mutation takes the journey lock first, in the same order as creation and cancellation.
 */
@Slf4j
@Service
public class ReservationHoldService {

    private static final String ENTITY = "RESERVATION";
    private static final int EXPIRY_BATCH = 100;

    private final ReservationRepository reservationRepository;
    private final ReservationSeatRepository reservationSeatRepository;
    private final JourneyRepository journeyRepository;
    private final ReservationAccessPolicy accessPolicy;
    private final HoldPolicy holdPolicy;
    private final ReservationReleaseService releaseService;
    private final TicketService ticketService;
    private final ReservationMapper mapper;
    private final AuditService auditService;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate transactionTemplate;
    private final Clock clock;

    public ReservationHoldService(ReservationRepository reservationRepository,
                                  ReservationSeatRepository reservationSeatRepository,
                                  JourneyRepository journeyRepository, ReservationAccessPolicy accessPolicy,
                                  HoldPolicy holdPolicy, ReservationReleaseService releaseService,
                                  TicketService ticketService, ReservationMapper mapper, AuditService auditService,
                                  ApplicationEventPublisher events, PlatformTransactionManager txManager,
                                  Clock clock) {
        this.reservationRepository = reservationRepository;
        this.reservationSeatRepository = reservationSeatRepository;
        this.journeyRepository = journeyRepository;
        this.accessPolicy = accessPolicy;
        this.holdPolicy = holdPolicy;
        this.releaseService = releaseService;
        this.ticketService = ticketService;
        this.mapper = mapper;
        this.auditService = auditService;
        this.events = events;
        this.transactionTemplate = new TransactionTemplate(txManager);
        this.clock = clock;
    }

    // ------------------------------------------------------------------ confirm

    /**
     * The customer confirmed (usually on WhatsApp): the hold becomes a CONFIRMED reservation with a ticket.
     * A hold whose time passed but that the expiry job has not processed yet can still be confirmed: its
     * seats were never released.
     */
    @Transactional
    public ReservationResponse confirm(AuthenticatedUser actor, UUID reservationId) {
        Instant now = Instant.now(clock);
        Locked locked = lock(reservationId);
        Reservation reservation = locked.reservation();
        accessPolicy.assertCanConfirm(actor, reservation);
        assertPending(reservation);
        if (locked.journey().hasDeparted(now)) {
            throw new BusinessException(ErrorCode.JOURNEY_NOT_BOOKABLE);
        }

        Instant heldUntil = reservation.getExpiresAt();
        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservation.setConfirmedAt(now);
        reservation.setConfirmedBy(actor.id());
        reservation.setExpiresAt(null);
        Ticket ticket = ticketService.issue(reservation);
        reservationRepository.flush();

        List<ReservationSeat> seats = reservationSeatRepository.findByReservationIdWithDetails(reservationId);
        auditService.record(AuditAction.RESERVATION_CONFIRMED, ENTITY, reservationId,
                Map.of("status", ReservationStatus.PENDING, "expiresAt", heldUntil),
                Map.of("status", ReservationStatus.CONFIRMED, "ticketNumber", ticket.getTicketNumber()));
        events.publishEvent(ReservationNotification.of(ReservationNotification.Type.CONFIRMED, reservation,
                seats.size()));
        log.info("Reservation {} confirmed by {}", reservation.getReservationNumber(), actor.id());
        return mapper.toResponse(reservation, seats, ticket.getTicketNumber());
    }

    // ------------------------------------------------------------------ extend

    /** Gives the customer more time; never past the booking cut-off. */
    @Transactional
    public ReservationResponse extendHold(AuthenticatedUser actor, UUID reservationId, Integer minutes) {
        Instant now = Instant.now(clock);
        Locked locked = lock(reservationId);
        Reservation reservation = locked.reservation();
        accessPolicy.assertCanConfirm(actor, reservation);
        assertPending(reservation);

        Instant previous = reservation.getExpiresAt();
        Instant extended = minutes == null ? holdPolicy.holdUntil(locked.journey(), now)
                : holdPolicy.holdUntil(locked.journey(), now, Duration.ofMinutes(minutes));
        if (!extended.isAfter(now)) {
            throw new BusinessException(ErrorCode.JOURNEY_NOT_BOOKABLE);
        }
        reservation.setExpiresAt(extended);
        reservationRepository.flush();

        auditService.record(AuditAction.RESERVATION_HOLD_EXTENDED, ENTITY, reservationId,
                Map.of("expiresAt", previous), Map.of("expiresAt", extended));
        log.info("Hold {} extended until {}", reservation.getReservationNumber(), extended);
        return mapper.toResponse(reservation, reservationSeatRepository.findByReservationIdWithDetails(reservationId),
                null);
    }

    // ------------------------------------------------------------------ expiry

    /**
     * Expires every PENDING hold whose time is up and releases its seats. Each hold runs in its own
     * transaction, so one failure does not block the others. Called by {@link HoldExpiryJob}.
     *
     * @return number of holds expired
     */
    public int expireDueHolds(Instant now) {
        int expired = 0;
        List<UUID> due;
        do {
            due = reservationRepository.findDueHoldIds(now, PageRequest.of(0, EXPIRY_BATCH));
            int expiredInBatch = 0;
            for (UUID id : due) {
                try {
                    if (Boolean.TRUE.equals(transactionTemplate.execute(status -> expireOne(id, now)))) {
                        expiredInBatch++;
                    }
                } catch (RuntimeException e) {
                    log.error("Could not expire hold {}", id, e);
                }
            }
            expired += expiredInBatch;
            if (expiredInBatch == 0) {
                break; // nothing changed (e.g. every row failed): do not loop on the same rows
            }
        } while (due.size() == EXPIRY_BATCH);
        if (expired > 0) {
            log.info("Expired {} unconfirmed hold(s)", expired);
        }
        return expired;
    }

    private boolean expireOne(UUID reservationId, Instant now) {
        Locked locked = lock(reservationId);
        Reservation reservation = locked.reservation();
        if (!reservation.isHoldExpired(now)) {
            return false; // confirmed, cancelled or extended meanwhile
        }
        Instant heldUntil = reservation.getExpiresAt();
        int seats = reservation.getSeats().size();
        releaseService.expireAndRelease(reservation, now);
        reservationRepository.flush();
        auditService.recordAs(null, AuditAction.RESERVATION_EXPIRED, ENTITY, reservationId,
                Map.of("status", ReservationStatus.PENDING), Map.of("status", ReservationStatus.EXPIRED,
                        "expiresAt", heldUntil));
        events.publishEvent(ReservationNotification.of(ReservationNotification.Type.HOLD_EXPIRED, reservation,
                seats));
        return true;
    }

    // ------------------------------------------------------------------ helpers

    private record Locked(Journey journey, Reservation reservation) {
    }

    /** Lock order: journey first (same as creation and cancellation) to avoid deadlocks. */
    private Locked lock(UUID reservationId) {
        UUID journeyId = reservationRepository.findJourneyIdById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        Journey journey = journeyRepository.findByIdForUpdate(journeyId).orElseThrow(JourneyNotFoundException::new);
        Reservation reservation = reservationRepository.findWithDetailsById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        return new Locked(journey, reservation);
    }

    private static void assertPending(Reservation reservation) {
        if (reservation.getStatus() == ReservationStatus.EXPIRED) {
            throw new BusinessException(ErrorCode.RESERVATION_HOLD_EXPIRED);
        }
        if (reservation.getStatus() != ReservationStatus.PENDING) {
            throw new BusinessException(ErrorCode.RESERVATION_NOT_PENDING);
        }
    }
}
