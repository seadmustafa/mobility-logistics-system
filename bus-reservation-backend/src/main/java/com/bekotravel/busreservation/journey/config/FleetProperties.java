package com.bekotravel.busreservation.journey.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * How departures are assigned to vehicles ({@code app.fleet}).
 *
 * @param allowOverlappingTrips true lets one vehicle be on departures whose times overlap. Beko Travel runs daily
 *                              departures on both lines with two 17-seat shuttles, so the planned vehicle is a
 *                              seat plan, not a promise that this very van drives; the office assigns the real
 *                              vehicle. Set false once every departure has its own vehicle.
 */
@ConfigurationProperties(prefix = "app.fleet")
public record FleetProperties(Boolean allowOverlappingTrips) {

    public FleetProperties {
        allowOverlappingTrips = allowOverlappingTrips == null || allowOverlappingTrips;
    }
}
