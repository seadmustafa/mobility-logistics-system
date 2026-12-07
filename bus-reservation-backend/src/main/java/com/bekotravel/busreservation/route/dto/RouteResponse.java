package com.bekotravel.busreservation.route.dto;

import com.bekotravel.busreservation.route.entity.Route;
import com.bekotravel.busreservation.route.entity.RouteStatus;
import com.bekotravel.busreservation.route.entity.RouteStop;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record RouteResponse(UUID id, String code, String name, String origin, String destination,
                            RouteStatus status, List<RouteStopResponse> stops, Instant createdAt,
                            Instant updatedAt) {

    public static RouteResponse from(Route r, List<RouteStop> stops) {
        return new RouteResponse(r.getId(), r.getCode(), r.getName(), r.getOrigin(), r.getDestination(),
                r.getStatus(), stops.stream().map(RouteStopResponse::from).toList(), r.getCreatedAt(),
                r.getUpdatedAt());
    }
}
