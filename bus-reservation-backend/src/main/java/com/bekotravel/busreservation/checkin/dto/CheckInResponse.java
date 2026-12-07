package com.bekotravel.busreservation.checkin.dto;

import com.bekotravel.busreservation.checkin.entity.CheckInStatus;
import com.bekotravel.busreservation.reservation.dto.PassengerResponse;
import com.bekotravel.busreservation.reservation.dto.ReservationJourneyInfo;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** {@code checkInStatus}/{@code checkedInAt}/{@code checkedInBy} are null when not checked in yet. */
public record CheckInResponse(String ticketNumber, String reservationNumber, TicketStatus ticketStatus,
                              ReservationStatus reservationStatus, CheckInStatus checkInStatus, UUID checkInId,
                              Instant checkedInAt, UUID checkedInBy, ReservationJourneyInfo journey,
                              List<PassengerResponse> passengers) {
}
