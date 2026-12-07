package com.bekotravel.busreservation.checkin.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.checkin.dto.CheckInRequest;
import com.bekotravel.busreservation.checkin.dto.CheckInResponse;
import com.bekotravel.busreservation.checkin.entity.CheckIn;
import com.bekotravel.busreservation.checkin.entity.CheckInStatus;
import com.bekotravel.busreservation.checkin.repository.CheckInRepository;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.TicketNotFoundException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.util.ConstraintViolations;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.reservation.service.ReservationMapper;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import com.bekotravel.busreservation.ticket.service.TicketQrSigner;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Service
@Transactional(readOnly = true)
public class CheckInService {

    private static final String ENTITY = "TICKET";

    private final TicketRepository ticketRepository;
    private final CheckInRepository checkInRepository;
    private final ReservationSeatRepository reservationSeatRepository;
    private final StoreAccessService storeAccessService;
    private final CheckInPolicy policy;
    private final TicketQrSigner qrSigner;
    private final ReservationMapper reservationMapper;
    private final AuditService auditService;
    private final Clock clock;

    public CheckInService(TicketRepository ticketRepository, CheckInRepository checkInRepository,
                          ReservationSeatRepository reservationSeatRepository, StoreAccessService storeAccessService,
                          CheckInPolicy policy, TicketQrSigner qrSigner, ReservationMapper reservationMapper,
                          AuditService auditService, Clock clock) {
        this.ticketRepository = ticketRepository;
        this.checkInRepository = checkInRepository;
        this.reservationSeatRepository = reservationSeatRepository;
        this.storeAccessService = storeAccessService;
        this.policy = policy;
        this.qrSigner = qrSigner;
        this.reservationMapper = reservationMapper;
        this.auditService = auditService;
        this.clock = clock;
    }

    @Transactional
    public CheckInResponse checkIn(AuthenticatedUser actor, CheckInRequest request) {
        String ticketNumber = resolveTicketNumber(request);
        // Row lock: two scanners checking in the same ticket are serialized.
        ticketRepository.findByTicketNumberForUpdate(ticketNumber).orElseThrow(TicketNotFoundException::new);
        Ticket ticket = ticketRepository.findWithDetailsByTicketNumber(ticketNumber)
                .orElseThrow(TicketNotFoundException::new);
        Reservation reservation = ticket.getReservation();
        Journey journey = reservation.getJourney();
        storeAccessService.assertCanAccessStore(actor, journey.getStore().getId());

        Instant now = Instant.now(clock);
        if (checkInRepository.findActiveByTicketId(ticket.getId()).isPresent()) {
            throw new BusinessException(ErrorCode.ALREADY_CHECKED_IN);
        }
        policy.assertCanCheckIn(ticket, reservation, journey, now);

        CheckIn checkIn = new CheckIn();
        checkIn.setTicket(ticket);
        checkIn.setCheckedInBy(actor.id());
        checkIn.setCheckedInAt(now);
        checkIn.setStatus(CheckInStatus.CHECKED_IN);
        try {
            checkInRepository.saveAndFlush(checkIn);
        } catch (DataIntegrityViolationException e) {
            if (ConstraintViolations.isViolationOf(e, "uq_check_ins_active_ticket")) {
                throw new BusinessException(ErrorCode.ALREADY_CHECKED_IN);
            }
            throw e;
        }
        ticket.setTicketStatus(TicketStatus.USED);
        auditService.record(AuditAction.CHECKIN_COMPLETED, ENTITY, ticket.getId(),
                Map.of("ticketNumber", ticketNumber, "reservationNumber", reservation.getReservationNumber()));
        log.info("Ticket {} checked in by {}", ticketNumber, actor.id());
        return toResponse(ticket, Optional.of(checkIn));
    }

    public CheckInResponse status(AuthenticatedUser actor, String ticketNumber) {
        Ticket ticket = ticketRepository.findWithDetailsByTicketNumber(normalize(ticketNumber))
                .orElseThrow(TicketNotFoundException::new);
        storeAccessService.assertCanAccessStore(actor, ticket.getReservation().getJourney().getStore().getId());
        return toResponse(ticket, checkInRepository.findActiveByTicketId(ticket.getId()));
    }

    private String resolveTicketNumber(CheckInRequest request) {
        if (request.qrPayload() != null && !request.qrPayload().isBlank()) {
            return qrSigner.verify(request.qrPayload().trim())
                    .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));
        }
        return normalize(request.ticketNumber());
    }

    private static String normalize(String ticketNumber) {
        return ticketNumber.trim().toUpperCase(Locale.ROOT);
    }

    private CheckInResponse toResponse(Ticket ticket, Optional<CheckIn> checkIn) {
        Reservation r = ticket.getReservation();
        return new CheckInResponse(ticket.getTicketNumber(), r.getReservationNumber(), ticket.getTicketStatus(),
                r.getStatus(), checkIn.map(CheckIn::getStatus).orElse(null), checkIn.map(CheckIn::getId).orElse(null),
                checkIn.map(CheckIn::getCheckedInAt).orElse(null), checkIn.map(CheckIn::getCheckedInBy).orElse(null),
                reservationMapper.journeyInfo(r.getJourney()),
                reservationMapper.passengers(reservationSeatRepository.findByReservationIdWithDetails(r.getId())));
    }
}
