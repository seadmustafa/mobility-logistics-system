package com.bekotravel.busreservation.reservation.service;

import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.reservation.dto.ContactInfo;
import com.bekotravel.busreservation.reservation.dto.PassengerResponse;
import com.bekotravel.busreservation.reservation.dto.PublicReservationResponse;
import com.bekotravel.busreservation.reservation.dto.ReservationJourneyInfo;
import com.bekotravel.busreservation.reservation.dto.ReservationResponse;
import com.bekotravel.busreservation.reservation.dto.ReservationSummaryResponse;
import com.bekotravel.busreservation.reservation.dto.StopInfo;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import com.bekotravel.busreservation.route.entity.Route;
import com.bekotravel.busreservation.route.entity.RouteStop;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ReservationMapper {

    public ReservationJourneyInfo journeyInfo(Journey j) {
        Route r = j.getRoute();
        return new ReservationJourneyInfo(j.getId(), r.getCode(), r.getName(), r.getOrigin(), r.getDestination(),
                j.getDepartureTime(), j.getArrivalTime(), j.getStatus(), j.getStore().getId());
    }

    public List<PassengerResponse> passengers(List<ReservationSeat> seats) {
        return seats.stream().map(rs -> new PassengerResponse(rs.getPassenger().getId(),
                rs.getPassenger().getFirstName(), rs.getPassenger().getLastName(), rs.getPassenger().getEmail(),
                rs.getPassenger().getPhone(), rs.getPassenger().getDateOfBirth(), rs.getSeat().getId(),
                rs.getSeat().getSeatNumber())).toList();
    }

    public StopInfo stop(RouteStop stop) {
        return stop == null ? null : new StopInfo(stop.getId(), stop.getStopName(), stop.getCity(), stop.getCountry(),
                stop.getSequenceNumber());
    }

    public ContactInfo contact(Reservation r) {
        if (r.getContactName() == null && r.getContactPhone() == null) {
            return null;
        }
        return new ContactInfo(r.getContactName(), r.getContactPhone(), r.getContactEmail(), r.getNotes());
    }

    public ReservationResponse toResponse(Reservation r, List<ReservationSeat> seats, String ticketNumber) {
        return new ReservationResponse(r.getId(), r.getReservationNumber(), r.getStatus(), r.getSource(),
                r.getUser() == null ? null : r.getUser().getId(), r.getCreatedBy(), journeyInfo(r.getJourney()),
                passengers(seats), r.getTotalAmount(), r.getCurrency(), ticketNumber, contact(r),
                stop(r.getBoardingStop()), stop(r.getDropOffStop()), r.getExpiresAt(), r.getConfirmedAt(),
                r.getCreatedAt(), r.getCancelledAt());
    }

    public ReservationSummaryResponse toSummary(Reservation r) {
        return new ReservationSummaryResponse(r.getId(), r.getReservationNumber(), r.getStatus(), r.getSource(),
                r.getUser() == null ? null : r.getUser().getId(), journeyInfo(r.getJourney()), r.getTotalAmount(),
                r.getCurrency(), contact(r), stop(r.getBoardingStop()), stop(r.getDropOffStop()), r.getExpiresAt(),
                r.getCreatedAt(), r.getCancelledAt());
    }

    public PublicReservationResponse toPublic(Reservation r, List<ReservationSeat> seats, String ticketNumber) {
        List<PublicReservationResponse.Passenger> passengers = seats.stream()
                .map(rs -> new PublicReservationResponse.Passenger(rs.getPassenger().getFirstName(),
                        rs.getPassenger().getLastName(), rs.getSeat().getSeatNumber()))
                .toList();
        return new PublicReservationResponse(r.getReservationNumber(), r.getStatus(), r.getExpiresAt(),
                journeyInfo(r.getJourney()), stop(r.getBoardingStop()), stop(r.getDropOffStop()), passengers,
                r.getTotalAmount(), r.getCurrency(), r.getContactName(), r.getContactPhone(), ticketNumber,
                r.getCreatedAt());
    }
}
