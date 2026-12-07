package com.bekotravel.busreservation.ticket.dto;

import com.bekotravel.busreservation.reservation.dto.PassengerResponse;
import com.bekotravel.busreservation.reservation.dto.ReservationJourneyInfo;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;

import java.time.Instant;
import java.util.List;

/**
 * Everything the frontend needs to render/download a ticket.
 *
 * @param qrPayload signed reference to encode in the QR code; contains no personal data
 */
public record TicketResponse(String ticketNumber, String reservationNumber, TicketStatus status,
                             ReservationStatus reservationStatus, Instant issuedAt, String qrPayload,
                             ReservationJourneyInfo journey, List<PassengerResponse> passengers) {
}
