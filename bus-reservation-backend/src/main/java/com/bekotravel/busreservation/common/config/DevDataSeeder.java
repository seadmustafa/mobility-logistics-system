package com.bekotravel.busreservation.common.config;

import com.bekotravel.busreservation.bus.dto.BusRequest;
import com.bekotravel.busreservation.bus.dto.BusResponse;
import com.bekotravel.busreservation.bus.dto.SeatLayoutRequest;
import com.bekotravel.busreservation.bus.dto.SeatRequest;
import com.bekotravel.busreservation.bus.entity.BusStatus;
import com.bekotravel.busreservation.bus.entity.BusType;
import com.bekotravel.busreservation.bus.entity.SeatPosition;
import com.bekotravel.busreservation.bus.entity.SeatStatus;
import com.bekotravel.busreservation.bus.service.BusService;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.security.Permissions;
import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.journey.dto.JourneyRequest;
import com.bekotravel.busreservation.journey.dto.JourneySeatResponse;
import com.bekotravel.busreservation.journey.service.JourneyService;
import com.bekotravel.busreservation.reservation.dto.CreateReservationRequest;
import com.bekotravel.busreservation.reservation.dto.PassengerRequest;
import com.bekotravel.busreservation.reservation.dto.PublicPassengerRequest;
import com.bekotravel.busreservation.reservation.dto.PublicReservationRequest;
import com.bekotravel.busreservation.reservation.service.PublicBookingService;
import com.bekotravel.busreservation.reservation.service.ReservationService;
import com.bekotravel.busreservation.route.entity.RouteStatus;
import com.bekotravel.busreservation.route.service.RouteService;
import com.bekotravel.busreservation.store.dto.StoreRequest;
import com.bekotravel.busreservation.store.dto.StoreResponse;
import com.bekotravel.busreservation.store.service.StoreService;
import com.bekotravel.busreservation.user.dto.CreateUserRequest;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.bekotravel.busreservation.user.repository.UserRepository;
import com.bekotravel.busreservation.user.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * DEVELOPMENT ONLY. Seeds offices, buses, six weeks of departures, users, one confirmed reservation and one
 * website hold, so the website and the admin panel can be built against a running API. Never active outside
 * the {@code dev} profile, and the seed password comes from APP_SEED_PASSWORD.
 * <p>
 * Both lines are reference data created by Flyway: Italy (Durrës ↔ Ventimiglia, {@code DUR-VTM} /
 * {@code VTM-DUR}, V14) and France (Tiranë ↔ Roanne, {@code TIR-ROA} / {@code ROA-TIR}, V15). This seeder only
 * schedules departures on them: daily at 18:00 in both directions, at the full-line fare (V18).
 * <p>
 * The fleet is two 17-seat shuttles: one serves the Italy line, the other the France line. A trip lasts up to
 * 34 h 35 min, so the daily departures of a line overlap; that is allowed ({@code app.fleet}) and the office
 * assigns the vehicle that really drives.
 * <p>
 * On an empty database it seeds everything. On an existing one it retires the old placeholder routes
 * ({@code IT-OUT}, {@code IT-RET}, {@code FR-OUT}, {@code FR-RET}) and the old 52-seat coaches, adds the
 * shuttles and tops up the timetable, so a dev database never runs out of upcoming departures.
 * <p>
 * Stop cities match the website's stop catalog (src/lib/booking-data.ts in beko-travel-web): the website
 * finds journeys and boarding/drop-off stops by city name.
 */
@Slf4j
@Component
@Profile("dev")
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    private static final ZoneId TIRANE = ZoneId.of("Europe/Tirane");
    private static final int WEEKS_AHEAD = 6;
    private static final String STORE_CODE = "SHK";

    /** Line route codes, created by the V14 (Italy) and V15 (France) migrations. */
    private static final String ITALY_OUT = "DUR-VTM";
    private static final String ITALY_RETURN = "VTM-DUR";
    private static final String FRANCE_OUT = "TIR-ROA";
    private static final String FRANCE_RETURN = "ROA-TIR";
    /** Placeholder routes of earlier dev databases, replaced by the real lines. */
    private static final List<String> RETIRED_ROUTES = List.of("IT-OUT", "IT-RET", "FR-OUT", "FR-RET");

    /** The two shuttles: 17 seats each (rows of 1 + 2, two seats in the back row). */
    private static final String ITALY_SHUTTLE = "AA-201-BK";
    private static final String FRANCE_SHUTTLE = "AA-202-BK";
    private static final int SHUTTLE_SEATS = 17;
    /** Vehicles of earlier dev databases (52-seat coaches, a 16-seat minibus), replaced by the shuttles. */
    private static final List<String> RETIRED_BUSES = List.of("AA-101-BK", "AA-102-BK", "AA-103-BK", "AA-104-BK",
            "AA-105-BK", "AA-106-BK", "AA-107-BK", "AA-108-BK", "AA-109-BK", "AA-110-BK", "AA-111-BK", "AA-112-BK",
            "AC-789-BK");

    /** Daily timetable: one shuttle per line. The price is the full-line fare; shorter trips cost the fare of
     * their stop abroad (route_stops.fare, Flyway V18). */
    private record Line(String routeCode, String shuttle, LocalTime time, String price) {
    }

    private static final List<Line> LINES = List.of(
            new Line(ITALY_OUT, ITALY_SHUTTLE, LocalTime.of(18, 0), "70.00"),
            new Line(ITALY_RETURN, ITALY_SHUTTLE, LocalTime.of(18, 0), "70.00"),
            new Line(FRANCE_OUT, FRANCE_SHUTTLE, LocalTime.of(18, 0), "120.00"),
            new Line(FRANCE_RETURN, FRANCE_SHUTTLE, LocalTime.of(18, 0), "120.00"));

    private final UserRepository userRepository;
    private final StoreService storeService;
    private final UserService userService;
    private final BusService busService;
    private final RouteService routeService;
    private final JourneyService journeyService;
    private final ReservationService reservationService;
    private final PublicBookingService publicBookingService;
    private final AppProperties properties;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    public DevDataSeeder(UserRepository userRepository, StoreService storeService, UserService userService,
                         BusService busService, RouteService routeService, JourneyService journeyService,
                         ReservationService reservationService, PublicBookingService publicBookingService,
                         AppProperties properties, JdbcTemplate jdbc, Clock clock) {
        this.userRepository = userRepository;
        this.storeService = storeService;
        this.userService = userService;
        this.busService = busService;
        this.routeService = routeService;
        this.journeyService = journeyService;
        this.reservationService = reservationService;
        this.publicBookingService = publicBookingService;
        this.properties = properties;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByUsernameIgnoreCase("admin")) {
            // Existing dev database: keep it, only replace the placeholder Italy routes and make sure the
            // timetable reaches six weeks ahead again.
            boolean retired = retirePlaceholderRoutes();
            retired |= retireOldBuses();
            UUID store = idsBy("SELECT code, id FROM stores").get(STORE_CODE);
            if (store != null) {
                createMissingShuttles(store);
            }
            int added = scheduleDepartures();
            if (retired) {
                seedWebsiteHold(firstJourney(ITALY_OUT));
            }
            log.info("Dev seed skipped: data already present ({} departure(s) added to keep {} weeks ahead)",
                    added, WEEKS_AHEAD);
            return;
        }
        String password = properties.seed().password();
        log.warn("Seeding DEVELOPMENT data (users admin / manager / user). Never enable in production.");

        // ---------------------------------------------------------------- offices and people
        StoreResponse shkoder = storeService.create(new StoreRequest(STORE_CODE, "Beko Travel Shkodër",
                "Pranë Stadiumit Loro Boriçi", "Shkodër", "AL", "Europe/Tirane"));
        StoreResponse tirana = storeService.create(new StoreRequest("TIR", "Beko Travel Tiranë",
                "Terminali i Autobusëve", "Tiranë", "AL", "Europe/Tirane"));
        storeService.create(new StoreRequest("DUR", "Beko Travel Durrës", "Lagjja 1, Porti Detar", "Durrës", "AL",
                "Europe/Tirane"));

        userService.create(new CreateUserRequest("admin", "admin@example.com", password, "Ada", "Admin",
                RoleName.ADMIN, null, "en"));
        userService.create(new CreateUserRequest("manager", "manager@example.com", password, "Marco", "Manager",
                RoleName.STORE_MANAGER, Set.of(shkoder.id(), tirana.id()), "it"));
        UserResponse customer = userService.create(new CreateUserRequest("user", "user@example.com", password,
                "Ulsi", "User", RoleName.USER, null, "sq"));

        // ---------------------------------------------------------------- fleet (two 17-seat shuttles)
        createMissingShuttles(shkoder.id());
        UUID italyShuttle = idsBy("SELECT registration_number, id FROM buses").get(ITALY_SHUTTLE);

        // ---------------------------------------------------------------- network (from Flyway V14 / V15)
        UUID italyOut = activeRoutes().get(ITALY_OUT);

        // ---------------------------------------------------------------- weekly departures
        scheduleDepartures();
        UUID firstItaly = firstJourney(ITALY_OUT);

        // Departs soon: useful for trying check-in.
        if (italyOut != null) {
            Instant soon = Instant.now(clock).plus(Duration.ofHours(3)).truncatedTo(ChronoUnit.MINUTES);
            journeyService.create(new JourneyRequest(italyOut, italyShuttle, shkoder.id(), soon,
                    soon.plus(Duration.ofMinutes(durationMinutes(italyOut))), new BigDecimal("70.00"), "EUR"));
        }

        // ---------------------------------------------------------------- sample bookings
        if (firstItaly != null) {
            List<JourneySeatResponse> seats = journeyService.getSeatMap(firstItaly).seats();
            AuthenticatedUser asCustomer = new AuthenticatedUser(customer.id(), customer.username(),
                    Set.of(RoleName.USER), Set.of(Permissions.RESERVATION_CREATE));
            reservationService.create(asCustomer, new CreateReservationRequest(firstItaly,
                    List.of(new PassengerRequest("Ulsi", "User", "user@example.com", "+355 69 000 0000", null),
                            new PassengerRequest("Era", "User", null, null, null)),
                    List.of(seats.get(0).seatId(), seats.get(1).seatId()), null));
        }
        seedWebsiteHold(firstItaly);
        log.info("Dev seed complete");
    }

    /**
     * Creates the weekly departures of every line for the next {@link #WEEKS_AHEAD} weeks, skipping days that
     * already have one. Lines whose route or coach is missing (custom data) are skipped.
     *
     * @return number of departures created
     */
    private int scheduleDepartures() {
        Map<String, UUID> routes = activeRoutes();
        Map<String, UUID> buses = idsBy("SELECT registration_number, id FROM buses");
        UUID store = idsBy("SELECT code, id FROM stores").get(STORE_CODE);
        if (store == null) {
            return 0;
        }
        Set<String> existing = new HashSet<>(jdbc.query("""
                SELECT route_id, departure_time FROM journeys WHERE departure_time > now() AND status <> 'CANCELLED'
                """, (rs, i) -> rs.getObject(1, UUID.class) + "|"
                + rs.getTimestamp(2).toInstant().atZone(TIRANE).toLocalDate()));

        LocalDate today = LocalDate.now(clock.withZone(TIRANE));
        int created = 0;
        for (int day = 1; day <= WEEKS_AHEAD * 7; day++) {
            LocalDate date = today.plusDays(day);
            for (Line line : LINES) {
                UUID routeId = routes.get(line.routeCode());
                if (routeId == null || existing.contains(routeId + "|" + date)) {
                    continue;
                }
                UUID busId = buses.get(line.shuttle());
                if (busId == null) {
                    continue;
                }
                Instant departure = date.atTime(line.time()).atZone(TIRANE).toInstant();
                Instant arrival = departure.plus(Duration.ofMinutes(durationMinutes(routeId)));
                try {
                    journeyService.create(new JourneyRequest(routeId, busId, store, departure, arrival,
                            new BigDecimal(line.price()), "EUR"));
                    created++;
                } catch (RuntimeException e) {
                    // e.g. app.fleet.allow-overlapping-trips=false and the shuttle is still on the road
                    log.debug("Dev top-up: {} not scheduled on {}: {}", line.routeCode(), date, e.getMessage());
                }
            }
        }
        return created;
    }

    /** Creates the shuttles that do not exist yet: 17 seats, rows 1-5 in 1 + 2 and seats 6B, 6C at the back. */
    private void createMissingShuttles(UUID storeId) {
        Set<String> existing = idsBy("SELECT registration_number, id FROM buses").keySet();
        for (String registration : List.of(ITALY_SHUTTLE, FRANCE_SHUTTLE)) {
            if (existing.contains(registration)) {
                continue;
            }
            String name = ITALY_SHUTTLE.equals(registration) ? "Beko Shuttle Italia" : "Beko Shuttle France";
            BusResponse shuttle = busService.create(new BusRequest(registration, name, BusType.MINIBUS,
                    SHUTTLE_SEATS, storeId, new SeatLayoutRequest(5, 3, 1)));
            busService.addSeats(shuttle.id(), List.of(
                    new SeatRequest("6B", 6, 2, SeatPosition.MIDDLE, SeatStatus.ACTIVE),
                    new SeatRequest("6C", 6, 3, SeatPosition.WINDOW, SeatStatus.ACTIVE)));
        }
    }

    /**
     * Earlier dev databases had 52-seat coaches (and a 16-seat minibus). Cancels their upcoming departures
     * (releasing those bookings) and takes them out of service; the timetable is then refilled on the shuttles.
     *
     * @return whether anything was retired
     */
    private boolean retireOldBuses() {
        int retired = 0;
        int cancelled = 0;
        for (String registration : RETIRED_BUSES) {
            List<UUID> ids = jdbc.query(
                    "SELECT id FROM buses WHERE UPPER(registration_number) = ? AND status = 'ACTIVE'",
                    (rs, i) -> rs.getObject(1, UUID.class), registration);
            for (UUID busId : ids) {
                List<UUID> journeys = jdbc.query("""
                        SELECT id FROM journeys
                        WHERE bus_id = ? AND departure_time > now() AND status IN ('SCHEDULED', 'BOARDING')
                        """, (rs, i) -> rs.getObject(1, UUID.class), busId);
                for (UUID journeyId : journeys) {
                    journeyService.cancel(journeyId);
                    cancelled++;
                }
                try {
                    busService.changeStatus(busId, BusStatus.INACTIVE);
                    retired++;
                } catch (RuntimeException e) {
                    // still on the road (departed): stays active until it arrives, but gets no new departures
                    log.info("Dev seed: {} kept active until its current trip ends", registration);
                }
            }
        }
        if (retired > 0 || cancelled > 0) {
            log.info("Dev seed: {} old bus(es) replaced by the two 17-seat shuttles ({} upcoming departure(s) "
                    + "cancelled)", retired, cancelled);
        }
        return retired > 0 || cancelled > 0;
    }

    /**
     * Earlier dev databases had placeholder routes (IT-OUT / IT-RET / FR-OUT / FR-RET) with made-up times.
     * Cancels their upcoming departures (which releases their bookings and frees the coaches) and deactivates
     * them, so only the real lines are offered.
     *
     * @return whether anything was retired
     */
    private boolean retirePlaceholderRoutes() {
        List<UUID> routeIds = new ArrayList<>();
        for (String code : RETIRED_ROUTES) {
            routeIds.addAll(jdbc.query("SELECT id FROM routes WHERE UPPER(code) = ? AND status = 'ACTIVE'",
                    (rs, i) -> rs.getObject(1, UUID.class), code));
        }
        if (routeIds.isEmpty()) {
            return false;
        }
        int cancelled = 0;
        for (UUID routeId : routeIds) {
            List<UUID> journeys = jdbc.query("""
                    SELECT id FROM journeys
                    WHERE route_id = ? AND departure_time > now() AND status IN ('SCHEDULED', 'BOARDING')
                    """, (rs, i) -> rs.getObject(1, UUID.class), routeId);
            for (UUID journeyId : journeys) {
                journeyService.cancel(journeyId);
                cancelled++;
            }
            routeService.changeStatus(routeId, RouteStatus.INACTIVE);
        }
        log.info("Dev seed: retired placeholder routes {} ({} upcoming departure(s) cancelled)",
                RETIRED_ROUTES, cancelled);
        return true;
    }

    /** A website booking waiting for WhatsApp confirmation, so the admin panel has a hold to confirm. */
    private void seedWebsiteHold(UUID journeyId) {
        if (journeyId == null) {
            return;
        }
        try {
            publicBookingService.createHold(new PublicReservationRequest(journeyId, null, null,
                    List.of(new PublicPassengerRequest("Arta", "Hoxha")), "Arta Hoxha", "+355 69 111 2233", null,
                    "Seeded website booking"));
        } catch (RuntimeException e) {
            log.info("Dev website hold not created: {}", e.getMessage());
        }
    }

    /** Next scheduled departure of a route, or null. */
    private UUID firstJourney(String routeCode) {
        return jdbc.query("""
                SELECT j.id FROM journeys j JOIN routes r ON r.id = j.route_id
                WHERE UPPER(r.code) = ? AND j.departure_time > now() AND j.status = 'SCHEDULED'
                ORDER BY j.departure_time LIMIT 1
                """, (rs, i) -> rs.getObject(1, UUID.class), routeCode).stream().findFirst().orElse(null);
    }

    /** Active routes by upper-case code. */
    private Map<String, UUID> activeRoutes() {
        return idsBy("SELECT UPPER(code), id FROM routes WHERE status = 'ACTIVE'");
    }

    private Map<String, UUID> idsBy(String sql) {
        Map<String, UUID> result = new HashMap<>();
        jdbc.query(sql, (RowCallbackHandler) rs -> result.put(rs.getString(1), rs.getObject(2, UUID.class)));
        return result;
    }

    private int durationMinutes(UUID routeId) {
        Integer minutes = jdbc.queryForObject(
                "SELECT COALESCE(MAX(arrival_offset_minutes), 60) FROM route_stops WHERE route_id = ?",
                Integer.class, routeId);
        return minutes == null ? 60 : minutes;
    }
}
