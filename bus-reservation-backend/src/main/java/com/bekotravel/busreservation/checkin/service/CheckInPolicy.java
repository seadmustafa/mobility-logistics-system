package com.bekotravel.busreservation.checkin.service;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import com.bekotravel.busreservation.ticket.entity.TicketStatus;
import org.springframework.stereotype.Component;

import java.time.Instant;

/**
 * A ticket can be checked in when it is ACTIVE, its reservation is CONFIRMED and the journey is BOARDING,
 * or SCHEDULED within the check-in window before departure.
 */
@Component
public class CheckInPolicy {

    private final AppProperties.Booking booking;

    public CheckInPolicy(AppProperties properties) {
        this.booking = properties.booking();
    }

    public void assertCanCheckIn(Ticket ticket, Reservation reservation, Journey journey, Instant now) {
        if (ticket.getTicketStatus() == TicketStatus.USED) {
            throw new BusinessException(ErrorCode.ALREADY_CHECKED_IN);
        }
        if (ticket.getTicketStatus() != TicketStatus.ACTIVE) {
            throw new BusinessException(ErrorCode.TICKET_NOT_ACTIVE);
        }
        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new BusinessException(ErrorCode.CHECKIN_NOT_ALLOWED);
        }
        boolean boarding = journey.getStatus() == JourneyStatus.BOARDING;
        boolean scheduledInWindow = journey.getStatus() == JourneyStatus.SCHEDULED
                && !now.isBefore(journey.getDepartureTime().minus(booking.checkInOpensBeforeDeparture()))
                && now.isBefore(journey.getDepartureTime());
        if (!boarding && !scheduledInWindow) {
            throw new BusinessException(ErrorCode.CHECKIN_NOT_ALLOWED);
        }
    }
}
