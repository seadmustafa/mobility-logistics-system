package com.bekotravel.busreservation.journey.service;

import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.entity.SeatStatus;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import com.bekotravel.busreservation.route.entity.Route;
import com.bekotravel.busreservation.route.entity.RouteStop;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.Locale;
import java.util.UUID;

/** Type-safe, injection-free query building blocks for journeys. */
final class JourneySpecifications {

    private JourneySpecifications() {
    }

    static Specification<Journey> all() {
        return (root, q, cb) -> cb.conjunction();
    }

    static Specification<Journey> statusIn(Collection<JourneyStatus> statuses) {
        return (root, q, cb) -> root.get("status").in(statuses);
    }

    static Specification<Journey> departsAfter(Instant instant) {
        return (root, q, cb) -> cb.greaterThan(root.get("departureTime"), instant);
    }

    static Specification<Journey> departsBetween(Instant fromInclusive, Instant toExclusive) {
        return (root, q, cb) -> cb.and(
                fromInclusive == null ? cb.conjunction() : cb.greaterThanOrEqualTo(root.get("departureTime"), fromInclusive),
                toExclusive == null ? cb.conjunction() : cb.lessThan(root.get("departureTime"), toExclusive));
    }

    static Specification<Journey> priceBetween(BigDecimal min, BigDecimal max) {
        return (root, q, cb) -> cb.and(
                min == null ? cb.conjunction() : cb.greaterThanOrEqualTo(root.get("price"), min),
                max == null ? cb.conjunction() : cb.lessThanOrEqualTo(root.get("price"), max));
    }

    static Specification<Journey> storeIn(Collection<UUID> storeIds) {
        return (root, q, cb) -> root.get("store").get("id").in(storeIds);
    }

    static Specification<Journey> attributeEquals(String association, UUID id) {
        return (root, q, cb) -> cb.equal(root.get(association).get("id"), id);
    }

    /** Route starts at / ends at / passes through the given city (case-insensitive). */
    static Specification<Journey> servesCity(String city, boolean asOrigin) {
        String value = normalize(city);
        return (root, q, cb) -> {
            Join<Journey, Route> route = root.join("route");
            Subquery<Integer> stop = q.subquery(Integer.class);
            Root<RouteStop> s = stop.from(RouteStop.class);
            stop.select(cb.literal(1)).where(cb.equal(s.get("route"), route),
                    cb.equal(cb.lower(s.get("city")), value));
            return cb.or(cb.equal(cb.lower(route.get(asOrigin ? "origin" : "destination")), value), cb.exists(stop));
        };
    }

    /** Origin is served before destination on the route. */
    static Specification<Journey> servesPair(String origin, String destination) {
        String from = normalize(origin);
        String to = normalize(destination);
        return (root, q, cb) -> {
            Join<Journey, Route> route = root.join("route");
            Subquery<Integer> ordered = q.subquery(Integer.class);
            Root<RouteStop> s1 = ordered.from(RouteStop.class);
            Root<RouteStop> s2 = ordered.from(RouteStop.class);
            ordered.select(cb.literal(1)).where(
                    cb.equal(s1.get("route"), route), cb.equal(s2.get("route"), route),
                    cb.equal(cb.lower(s1.get("city")), from), cb.equal(cb.lower(s2.get("city")), to),
                    cb.lessThan(s1.get("sequenceNumber"), s2.get("sequenceNumber")));
            return cb.or(
                    cb.and(cb.equal(cb.lower(route.get("origin")), from),
                            cb.equal(cb.lower(route.get("destination")), to)),
                    cb.exists(ordered));
        };
    }

    /** At least {@code seats} ACTIVE seats of the journey's bus are not actively assigned. */
    static Specification<Journey> hasAvailableSeats(int seats) {
        return (root, q, cb) -> {
            Subquery<Long> free = q.subquery(Long.class);
            Root<BusSeat> seat = free.from(BusSeat.class);
            Subquery<Integer> taken = q.subquery(Integer.class);
            Root<ReservationSeat> rs = taken.from(ReservationSeat.class);
            taken.select(cb.literal(1)).where(cb.equal(rs.get("journey"), root), cb.equal(rs.get("seat"), seat),
                    cb.isNull(rs.get("releasedAt")));
            free.select(cb.count(seat)).where(cb.equal(seat.get("bus"), root.get("bus")),
                    cb.equal(seat.get("status"), SeatStatus.ACTIVE), cb.not(cb.exists(taken)));
            return cb.greaterThanOrEqualTo(free, (long) seats);
        };
    }

    private static String normalize(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
