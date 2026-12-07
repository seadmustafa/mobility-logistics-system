package com.bekotravel.busreservation.support;

import com.bekotravel.busreservation.bus.dto.BusRequest;
import com.bekotravel.busreservation.bus.dto.BusResponse;
import com.bekotravel.busreservation.bus.dto.SeatLayoutRequest;
import com.bekotravel.busreservation.bus.entity.BusType;
import com.bekotravel.busreservation.bus.service.BusService;
import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.journey.dto.JourneyRequest;
import com.bekotravel.busreservation.journey.dto.JourneyResponse;
import com.bekotravel.busreservation.journey.dto.JourneySeatResponse;
import com.bekotravel.busreservation.journey.service.JourneyService;
import com.bekotravel.busreservation.route.dto.RouteRequest;
import com.bekotravel.busreservation.route.dto.RouteResponse;
import com.bekotravel.busreservation.route.dto.RouteStopRequest;
import com.bekotravel.busreservation.route.service.RouteService;
import com.bekotravel.busreservation.store.dto.StoreRequest;
import com.bekotravel.busreservation.store.dto.StoreResponse;
import com.bekotravel.busreservation.store.service.StoreService;
import com.bekotravel.busreservation.user.dto.CreateUserRequest;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.bekotravel.busreservation.user.service.UserService;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

/** Builds domain fixtures through the real services, so tests exercise the same rules as the API. */
@Component
public class TestData {

    public static final String PASSWORD = "Test-password-123";
    private static final AtomicInteger COUNTER = new AtomicInteger();

    private final StoreService storeService;
    private final UserService userService;
    private final BusService busService;
    private final RouteService routeService;
    private final JourneyService journeyService;

    public TestData(StoreService storeService, UserService userService, BusService busService,
                    RouteService routeService, JourneyService journeyService) {
        this.storeService = storeService;
        this.userService = userService;
        this.busService = busService;
        this.routeService = routeService;
        this.journeyService = journeyService;
    }

    public StoreResponse store() {
        int n = COUNTER.incrementAndGet();
        return storeService.create(new StoreRequest("S" + n, "Store " + n, null, "Tirana", "AL", "Europe/Tirane"));
    }

    public UserResponse user(RoleName role, UUID... storeIds) {
        int n = COUNTER.incrementAndGet();
        return userService.create(new CreateUserRequest(role.name().toLowerCase() + n, "u" + n + "@example.com",
                PASSWORD, "First" + n, "Last" + n, role,
                storeIds.length == 0 ? null : Set.of(storeIds), "en"));
    }

    public BusResponse bus(UUID storeId, int rows, int columns) {
        int n = COUNTER.incrementAndGet();
        return busService.create(new BusRequest("REG-" + n, "Bus " + n, BusType.STANDARD, rows * columns, storeId,
                new SeatLayoutRequest(rows, columns, columns > 2 ? 2 : null)));
    }

    public RouteResponse route() {
        int n = COUNTER.incrementAndGet();
        return routeService.create(new RouteRequest("R" + n, "Tirana - Rome " + n, "Tirana", "Rome", List.of(
                new RouteStopRequest("Tirana", "Tirana", "AL", 1, null, 0),
                new RouteStopRequest("Durres", "Durrës", "AL", 2, 50, 60),
                new RouteStopRequest("Rome", "Rome", "IT", 3, 1200, null))));
    }

    public JourneyResponse journey(UUID routeId, UUID busId, UUID storeId, Instant departure) {
        return journeyService.create(new JourneyRequest(routeId, busId, storeId, departure,
                departure.plus(Duration.ofHours(20)), new BigDecimal("65.00"), "EUR"));
    }

    public List<JourneySeatResponse> seats(UUID journeyId) {
        return journeyService.getSeatMap(journeyId).seats();
    }

    /** A complete bookable setup: store, 2x2 bus, route, journey departing in {@code inFuture}. */
    public Scenario scenario(Duration inFuture) {
        StoreResponse store = store();
        BusResponse bus = bus(store.id(), 2, 2);
        RouteResponse route = route();
        JourneyResponse journey = journey(route.id(), bus.id(), store.id(), Instant.now().plus(inFuture));
        return new Scenario(store, bus, route, journey, seats(journey.id()));
    }

    public record Scenario(StoreResponse store, BusResponse bus, RouteResponse route, JourneyResponse journey,
                           List<JourneySeatResponse> seats) {
    }
}
