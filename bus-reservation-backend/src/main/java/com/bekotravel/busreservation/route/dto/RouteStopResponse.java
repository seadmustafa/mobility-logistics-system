package com.bekotravel.busreservation.route.dto;

import com.bekotravel.busreservation.route.entity.RouteStop;

import java.math.BigDecimal;
import java.util.UUID;

public record RouteStopResponse(UUID id, String stopName, String city, String country, int sequenceNumber,
                                Integer arrivalOffsetMinutes, Integer departureOffsetMinutes, BigDecimal fare) {

    public static RouteStopResponse from(RouteStop s) {
        return new RouteStopResponse(s.getId(), s.getStopName(), s.getCity(), s.getCountry(),
                s.getSequenceNumber(), s.getArrivalOffsetMinutes(), s.getDepartureOffsetMinutes(), s.getFare());
    }
}
