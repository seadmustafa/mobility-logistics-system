package com.bekotravel.busreservation.common.config;

import com.bekotravel.busreservation.bus.dto.BusRequest;
import com.bekotravel.busreservation.bus.dto.BusResponse;
import com.bekotravel.busreservation.bus.dto.SeatLayoutRequest;
import com.bekotravel.busreservation.bus.entity.BusType;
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
import com.bekotravel.busreservation.route.dto.RouteRequest;
import com.bekotravel.busreservation.route.dto.RouteResponse;
import com.bekotravel.busreservation.route.dto.RouteStopRequest;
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
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumSet;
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
 * The Italy line (Durrës ↔ Ventimiglia, routes {@code DUR-VTM} / {@code VTM-DUR}) is real reference data
 * created by Flyway (V14) with the operator's stop times; this seeder only schedules departures on it. The
 * France line is still a placeholder created here. Departure days and fares are placeholders too.
 * <p>
 * On an empty database it seeds everything. On an existing one it retires the old placeholder Italy routes
 * ({@code IT-OUT} / {@code IT-RET}) and tops up the weekly timetable, so a dev database never runs out of
 * upcoming departures.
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

    /** Italy line route codes, created by the V14 migration. */
    private static final String ITALY_OUT = "DUR-VTM";
    private static final String ITALY_RETURN = "VTM-DUR";
    /** Placeholder Italy routes of earlier dev databases, replaced by the real line. */
    private static final List<String> RETIRED_ROUTES = List.of("IT-OUT", "IT-RET");

    /** Weekly timetable: one coach per line direction. */
    private record Line(String routeCode, String bus, Set<DayOfWeek> days, LocalTime time, String price) {
    }

    // Italy: both directions leave at 18:00 and arrive at 04:35 two days later, so one coach per direction
    // runs twice a week without overlapping itself.
    private static final List<Line> LINES = List.of(
            new Line(ITALY_OUT, "AA-101-BK", EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.THURSDAY), LocalTime.of(18, 0),
                    "80.00"),
            new Line(ITALY_RETURN, "AA-102-BK", EnumSet.of(DayOfWeek.WEDNESDAY, DayOfWeek.SATURDAY),
                    LocalTime.of(18, 0), "80.00"),
            new Line("FR-OUT", "AA-103-BK", EnumSet.of(DayOfWeek.TUESDAY), LocalTime.of(7, 0), "120.00"),
            new Line("FR-RET", "AA-104-BK", EnumSet.of(DayOfWeek.FRIDAY), LocalTime.of(8, 0), "120.00"));

    private static final List<String[]> ALBANIA = List.of(
            new String[]{"Durrës", "AL"}, new String[]{"Tiranë", "AL"},
            new String[]{"Lezhë", "AL"}, new String[]{"Shkodër", "AL"});
    private static final List<String[]> FRANCE = List.of(
            new String[]{"Annemasse", "FR"}, new String[]{"Genève", "CH"}, new String[]{"Bourg-en-Bresse", "FR"},
            new String[]{"Albertville", "FR"}, new String[]{"Chambéry", "FR"}, new String[]{"Grenoble", "FR"},
            new String[]{"Lyon", "FR"}, new String[]{"Saint-Étienne", "FR"}, new String[]{"Roanne", "FR"});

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
            boolean retired = retirePlaceholderItalyRoutes();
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

        // ---------------------------------------------------------------- fleet (one coach per line direction)
        for (Line line : LINES) {
            busService.create(new BusRequest(line.bus(), "Beko Express " + line.routeCode(), BusType.STANDARD, 52,
                    shkoder.id(), new SeatLayoutRequest(13, 4, 2)));
        }
        BusResponse minibus = busService.create(new BusRequest("AC-789-BK", "Beko Shuttle", BusType.MINIBUS, 16,
                shkoder.id(), new SeatLayoutRequest(4, 4, 2)));

        // ---------------------------------------------------------------- network
        // The Italy line comes from the V14 migration; the France line is still a placeholder.
        route("FR-OUT", "Shqipëri → Francë", concat(ALBANIA, FRANCE));
        route("FR-RET", "Francë → Shqipëri", reversed(concat(ALBANIA, FRANCE)));
        UUID italyOut = activeRoutes().get(ITALY_OUT);

        // ---------------------------------------------------------------- weekly departures
        scheduleDepartures();
        UUID firstItaly = firstJourney(ITALY_OUT);

        // Departs soon: useful for trying check-in.
        if (italyOut != null) {
            Instant soon = Instant.now(clock).plus(Duration.ofHours(3)).truncatedTo(ChronoUnit.MINUTES);
            journeyService.create(new JourneyRequest(italyOut, minibus.id(), shkoder.id(), soon,
                    soon.plus(Duration.ofMinutes(durationMinutes(italyOut))), new BigDecimal("80.00"), "EUR"));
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
                UUID busId = buses.get(line.bus());
                if (routeId == null || busId == null || !line.days().contains(date.getDayOfWeek())
                        || existing.contains(routeId + "|" + date)) {
                    continue;
                }
                Instant departure = date.atTime(line.time()).atZone(TIRANE).toInstant();
                try {
                    journeyService.create(new JourneyRequest(routeId, busId, store, departure,
                            departure.plus(Duration.ofMinutes(durationMinutes(routeId))),
                            new BigDecimal(line.price()), "EUR"));
                    created++;
                } catch (RuntimeException e) {
                    // e.g. the coach was rescheduled by hand meanwhile: dev data, just skip that day
                    log.info("Dev top-up skipped {} on {}: {}", line.routeCode(), date, e.getMessage());
                }
            }
        }
        return created;
    }

    /**
     * Earlier dev databases had placeholder Italy routes (IT-OUT / IT-RET) with made-up times. Cancels their
     * upcoming departures (which releases their bookings and frees the coaches) and deactivates them, so only
     * the real Durrës ↔ Ventimiglia line is offered.
     *
     * @return whether anything was retired
     */
    private boolean retirePlaceholderItalyRoutes() {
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
        log.info("Dev seed: retired placeholder Italy routes {} ({} upcoming departure(s) cancelled)",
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

    /** Placeholder times: Albania stops 50 min apart, the long border-crossing leg, then 45 min apart. */
    private RouteResponse route(String code, String name, List<String[]> stops) {
        List<RouteStopRequest> requests = new ArrayList<>();
        int minutes = 0;
        for (int i = 0; i < stops.size(); i++) {
            String city = stops.get(i)[0];
            String country = stops.get(i)[1];
            if (i > 0) {
                boolean crossesBorder = !country.equals(requests.get(i - 1).country())
                        && ("AL".equals(country) || "AL".equals(requests.get(i - 1).country()));
                minutes += crossesBorder ? 780 : (country.equals("AL") ? 50 : 45);
            }
            Integer arrival = i == 0 ? null : minutes;
            Integer departure = i == stops.size() - 1 ? null : minutes + (i == 0 ? 0 : 10);
            if (i > 0) {
                minutes += 10;
            }
            requests.add(new RouteStopRequest(city, city, country, i + 1, arrival, departure));
        }
        String origin = stops.get(0)[0];
        String destination = stops.get(stops.size() - 1)[0];
        return routeService.create(new RouteRequest(code, name, origin, destination, requests));
    }

    private int durationMinutes(UUID routeId) {
        Integer minutes = jdbc.queryForObject(
                "SELECT COALESCE(MAX(arrival_offset_minutes), 60) FROM route_stops WHERE route_id = ?",
                Integer.class, routeId);
        return minutes == null ? 60 : minutes;
    }

    private static List<String[]> concat(List<String[]> a, List<String[]> b) {
        List<String[]> all = new ArrayList<>(a);
        all.addAll(b);
        return all;
    }

    private static List<String[]> reversed(List<String[]> stops) {
        List<String[]> copy = new ArrayList<>(stops);
        Collections.reverse(copy);
        return copy;
    }
}
