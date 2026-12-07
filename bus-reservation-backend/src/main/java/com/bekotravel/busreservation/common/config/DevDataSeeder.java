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
import com.bekotravel.busreservation.journey.dto.JourneyResponse;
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
 * DEVELOPMENT ONLY. Seeds the Beko Travel network (Albania ↔ Italy and Albania ↔ France lines, both
 * directions), offices, buses, six weeks of departures, users, one confirmed reservation and one website hold,
 * so the website and the admin panel can be built against a running API. Never active outside the {@code dev}
 * profile, and the seed password comes from APP_SEED_PASSWORD.
 * <p>
 * On an empty database it seeds everything. On an existing one it only tops up the weekly timetable, so a dev
 * database never runs out of upcoming departures.
 * <p>
 * Stop cities match the website's stop catalog (src/lib/booking-data.ts in beko-travel-web): the website
 * finds journeys and boarding/drop-off stops by city name. Times and prices are placeholders.
 */
@Slf4j
@Component
@Profile("dev")
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    private static final ZoneId TIRANE = ZoneId.of("Europe/Tirane");
    private static final int WEEKS_AHEAD = 6;
    private static final String STORE_CODE = "SHK";

    /** Weekly timetable: one coach per line direction. */
    private record Line(String routeCode, String bus, Set<DayOfWeek> days, LocalTime time, String price) {
    }

    private static final List<Line> LINES = List.of(
            new Line("IT-OUT", "AA-101-BK", EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.THURSDAY), LocalTime.of(7, 0),
                    "80.00"),
            new Line("IT-RET", "AA-102-BK", EnumSet.of(DayOfWeek.WEDNESDAY, DayOfWeek.SATURDAY), LocalTime.of(8, 0),
                    "80.00"),
            new Line("FR-OUT", "AA-103-BK", EnumSet.of(DayOfWeek.TUESDAY), LocalTime.of(7, 0), "120.00"),
            new Line("FR-RET", "AA-104-BK", EnumSet.of(DayOfWeek.FRIDAY), LocalTime.of(8, 0), "120.00"));

    private static final List<String[]> ALBANIA = List.of(
            new String[]{"Durrës", "AL"}, new String[]{"Tiranë", "AL"},
            new String[]{"Lezhë", "AL"}, new String[]{"Shkodër", "AL"});
    private static final List<String[]> ITALY = List.of(
            new String[]{"Trieste", "IT"}, new String[]{"Udine", "IT"}, new String[]{"Pordenone", "IT"},
            new String[]{"Portogruaro", "IT"}, new String[]{"Treviso", "IT"}, new String[]{"Venezia", "IT"},
            new String[]{"Padova", "IT"}, new String[]{"Vicenza", "IT"}, new String[]{"Verona", "IT"},
            new String[]{"Brescia", "IT"}, new String[]{"Dalmine", "IT"}, new String[]{"Bergamo", "IT"},
            new String[]{"Milano", "IT"}, new String[]{"Varese", "IT"});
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
            // Existing dev database: keep it, only make sure the timetable reaches six weeks ahead again.
            int added = scheduleDepartures();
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
        RouteResponse itOut = route("IT-OUT", "Shqipëri → Itali", concat(ALBANIA, ITALY));
        route("IT-RET", "Itali → Shqipëri", reversed(concat(ALBANIA, ITALY)));
        route("FR-OUT", "Shqipëri → Francë", concat(ALBANIA, FRANCE));
        route("FR-RET", "Francë → Shqipëri", reversed(concat(ALBANIA, FRANCE)));

        // ---------------------------------------------------------------- weekly departures
        scheduleDepartures();
        UUID firstItaly = jdbc.query("SELECT id FROM journeys WHERE route_id = ? ORDER BY departure_time LIMIT 1",
                (rs, i) -> rs.getObject(1, UUID.class), itOut.id()).stream().findFirst().orElse(null);

        // Departs soon: useful for trying check-in.
        Instant soon = Instant.now(clock).plus(Duration.ofHours(3)).truncatedTo(ChronoUnit.MINUTES);
        journeyService.create(new JourneyRequest(itOut.id(), minibus.id(), shkoder.id(), soon,
                soon.plus(Duration.ofMinutes(durationMinutes(itOut.id()))), new BigDecimal("80.00"), "EUR"));

        // ---------------------------------------------------------------- sample bookings
        if (firstItaly != null) {
            List<JourneySeatResponse> seats = journeyService.getSeatMap(firstItaly).seats();
            AuthenticatedUser asCustomer = new AuthenticatedUser(customer.id(), customer.username(),
                    Set.of(RoleName.USER), Set.of(Permissions.RESERVATION_CREATE));
            reservationService.create(asCustomer, new CreateReservationRequest(firstItaly,
                    List.of(new PassengerRequest("Ulsi", "User", "user@example.com", "+355 69 000 0000", null),
                            new PassengerRequest("Era", "User", null, null, null)),
                    List.of(seats.get(0).seatId(), seats.get(1).seatId()), null));
            // A website booking waiting for WhatsApp confirmation, so the admin panel has a hold to confirm.
            publicBookingService.createHold(new PublicReservationRequest(firstItaly, null, null,
                    List.of(new PublicPassengerRequest("Arta", "Hoxha")), "Arta Hoxha", "+355 69 111 2233", null,
                    "Seeded website booking"));
        }
        log.info("Dev seed complete");
    }

    /**
     * Creates the weekly departures of every line for the next {@link #WEEKS_AHEAD} weeks, skipping days that
     * already have one. Does nothing when the database does not contain the Beko network (custom data).
     *
     * @return number of departures created
     */
    private int scheduleDepartures() {
        Map<String, UUID> routes = idsBy("SELECT code, id FROM routes");
        Map<String, UUID> buses = idsBy("SELECT registration_number, id FROM buses");
        UUID store = idsBy("SELECT code, id FROM stores").get(STORE_CODE);
        if (store == null || LINES.stream().anyMatch(l -> !routes.containsKey(l.routeCode())
                || !buses.containsKey(l.bus()))) {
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
                if (!line.days().contains(date.getDayOfWeek()) || existing.contains(routeId + "|" + date)) {
                    continue;
                }
                Instant departure = date.atTime(line.time()).atZone(TIRANE).toInstant();
                try {
                    journeyService.create(new JourneyRequest(routeId, buses.get(line.bus()), store, departure,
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

    private Map<String, UUID> idsBy(String sql) {
        Map<String, UUID> result = new HashMap<>();
        jdbc.query(sql, (RowCallbackHandler) rs -> result.put(rs.getString(1), rs.getObject(2, UUID.class)));
        return result;
    }

    /** Albania stops 50 min apart, the long border-crossing leg, then foreign stops 45 min apart. */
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
