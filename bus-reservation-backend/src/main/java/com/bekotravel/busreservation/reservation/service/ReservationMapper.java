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

import java.time.Instant;
import java.util.List;

@Component
public class ReservationMapper {

    public ReservationJourneyInfo journeyInfo(Journey j) {
        Route r = j.getRoute();
        return new ReservationJourneyInfo(j.getId(), r.getCode(), r.getName(), r.getOrigin(), r.getDestination(),
                j.getDepartureTime(), j.getArrivalTime(), j.getStatus(), j.getStore().getId());
    }

    public List<PassengerResponse> passengers(List<ReservationSeat> seats) {
        return seats.stream().map(rs -> {
            var p = rs.getPassenger();
            Journey journey = rs.getJourney();
            return new PassengerResponse(p.getId(), p.getFirstName(), p.getLastName(), p.getEmail(), p.getPhone(),
                    p.getDateOfBirth(), rs.getSeat().getId(), rs.getSeat().getSeatNumber(), p.getPassportNumber(),
                    stop(p.getBoardingStop(), journey), stop(p.getDropOffStop(), journey), p.getFare(),
                    p.getExtraLuggageKg(), p.getLuggageFee());
        }).toList();
    }

    /** The stop with the coach's times there on this reservation's departure. */
    public StopInfo stop(RouteStop stop, Journey journey) {
        if (stop == null) {
            return null;
        }
        return new StopInfo(stop.getId(), stop.getStopName(), stop.getCity(), stop.getCountry(),
                stop.getSequenceNumber(), at(journey, stop.getArrivalOffsetMinutes()),
                at(journey, stop.getDepartureOffsetMinutes()));
    }

    private static Instant at(Journey journey, Integer offsetMinutes) {
        return offsetMinutes == null || journey == null ? null
                : journey.getDepartureTime().plusSeconds(offsetMinutes * 60L);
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
                stop(r.getBoardingStop(), r.getJourney()), stop(r.getDropOffStop(), r.getJourney()), r.getExpiresAt(), r.getConfirmedAt(),
                r.getCreatedAt(), r.getCancelledAt());
    }

    public ReservationSummaryResponse toSummary(Reservation r) {
        return new ReservationSummaryResponse(r.getId(), r.getReservationNumber(), r.getStatus(), r.getSource(),
                r.getUser() == null ? null : r.getUser().getId(), journeyInfo(r.getJourney()), r.getTotalAmount(),
                r.getCurrency(), contact(r), stop(r.getBoardingStop(), r.getJourney()), stop(r.getDropOffStop(), r.getJourney()), r.getExpiresAt(),
                r.getCreatedAt(), r.getCancelledAt());
    }

    public PublicReservationResponse toPublic(Reservation r, List<ReservationSeat> seats, String ticketNumber,
                                              boolean paid) {
        List<PublicReservationResponse.Passenger> passengers = seats.stream()
                .map(rs -> new PublicReservationResponse.Passenger(rs.getPassenger().getFirstName(),
                        rs.getPassenger().getLastName(), rs.getSeat().getSeatNumber()))
                .toList();
        return new PublicReservationResponse(r.getReservationNumber(), r.getStatus(), r.getExpiresAt(),
                journeyInfo(r.getJourney()), stop(r.getBoardingStop(), r.getJourney()),
                stop(r.getDropOffStop(), r.getJourney()), passengers,
                r.getTotalAmount(), r.getCurrency(), r.getContactName(), r.getContactPhone(), ticketNumber,
                r.getCreatedAt(), paid);
    }
}
