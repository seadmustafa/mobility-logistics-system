package com.bekotravel.busreservation.ticket.service;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.ReservationNotFoundException;
import com.bekotravel.busreservation.common.exception.TicketNotFoundException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.util.PhoneNumbers;
import com.bekotravel.busreservation.payment.service.PaymentService;
import com.bekotravel.busreservation.payment.service.ReceiptRecord;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.repository.ReservationSeatRepository;
import com.bekotravel.busreservation.reservation.validation.ReservationAccessPolicy;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.repository.TicketRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

/** The ticket PDF of a paid reservation, for staff (and the customer's own account) or the website lookup. */
@Service
@Transactional(readOnly = true)
public class TicketDocumentService {

    private final ReservationRepository reservationRepository;
    private final ReservationSeatRepository seatRepository;
    private final TicketRepository ticketRepository;
    private final ReservationAccessPolicy accessPolicy;
    private final PaymentService paymentService;
    private final TicketQrSigner qrSigner;
    private final TicketPdfService pdfService;

    public TicketDocumentService(ReservationRepository reservationRepository, ReservationSeatRepository seatRepository,
                                 TicketRepository ticketRepository, ReservationAccessPolicy accessPolicy,
                                 PaymentService paymentService, TicketQrSigner qrSigner, TicketPdfService pdfService) {
        this.reservationRepository = reservationRepository;
        this.seatRepository = seatRepository;
        this.ticketRepository = ticketRepository;
        this.accessPolicy = accessPolicy;
        this.paymentService = paymentService;
        this.qrSigner = qrSigner;
        this.pdfService = pdfService;
    }

    public TicketPdf forUser(AuthenticatedUser actor, UUID reservationId) {
        Reservation reservation = reservationRepository.findWithDetailsById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        accessPolicy.assertCanView(actor, reservation);
        return render(reservation);
    }

    /** Website: the booking reference plus the phone used to book (a wrong phone looks like an unknown number). */
    public TicketPdf forCustomer(String reservationNumber, String phone) {
        String number = reservationNumber == null ? "" : reservationNumber.trim().toUpperCase(Locale.ROOT);
        Reservation reservation = reservationRepository.findWithDetailsByReservationNumber(number)
                .filter(r -> r.getContactPhone() != null && PhoneNumbers.sameNumber(r.getContactPhone(), phone))
                .orElseThrow(ReservationNotFoundException::new);
        return render(reservation);
    }

    private TicketPdf render(Reservation reservation) {
        ReceiptRecord receipt = paymentService.find(reservation.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.TICKET_NOT_PAID));
        Ticket ticket = ticketRepository.findByReservationId(reservation.getId())
                .orElseThrow(TicketNotFoundException::new);
        byte[] bytes = pdfService.render(reservation, ticket,
                seatRepository.findByReservationIdWithDetails(reservation.getId()), receipt,
                qrSigner.checkInUrl(ticket.getTicketNumber()));
        return new TicketPdf("bileta-" + reservation.getReservationNumber() + ".pdf", bytes);
    }

    public record TicketPdf(String fileName, byte[] content) {
    }
}
