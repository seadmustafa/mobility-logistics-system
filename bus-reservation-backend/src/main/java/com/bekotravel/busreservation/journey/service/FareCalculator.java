package com.bekotravel.busreservation.journey.service;

import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.route.entity.RouteStop;

import java.math.BigDecimal;

/**
 * Price of one seat between two stops of a journey.
 *
 * <p>Fares are set per stop abroad: a ticket between Albania and that stop costs its fare, in both directions
 * (Italy line: up to Brescia €60, beyond €70; France line €120). Albanian stops have no fare. Between two stops
 * abroad the higher fare applies. Without stop fares — or without chosen stops — the journey's price applies,
 * which is the full-line fare.
 */
public final class FareCalculator {

    private FareCalculator() {
    }

    /** {@code boarding} / {@code dropOff} may be null: the route's first / last stop is meant. */
    public static BigDecimal fare(Journey journey, RouteStop boarding, RouteStop dropOff) {
        BigDecimal fare = max(fareOf(boarding), fareOf(dropOff));
        return fare != null ? fare : journey.getPrice();
    }

    private static BigDecimal fareOf(RouteStop stop) {
        return stop == null ? null : stop.getFare();
    }

    private static BigDecimal max(BigDecimal a, BigDecimal b) {
        if (a == null) {
            return b;
        }
        return b == null || a.compareTo(b) >= 0 ? a : b;
    }
}
