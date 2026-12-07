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
import java.util.List;
import java.util.Set;

/**
 * DEVELOPMENT ONLY. Seeds the Beko Travel network (Albania ↔ Italy and Albania ↔ France lines, both
 * directions), offices, buses, six weeks of departures, users, one confirmed reservation and one website hold,
 * so the website and the admin panel can be built against a running API. Never active outside the {@code dev}
 * profile; it only runs on an empty database, and the seed password comes from APP_SEED_PASSWORD.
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
    private final Clock clock;

    public DevDataSeeder(UserRepository userRepository, StoreService storeService, UserService userService,
                         BusService busService, RouteService routeService, JourneyService journeyService,
                         ReservationService reservationService, PublicBookingService publicBookingService,
                         AppProperties properties, Clock clock) {
        this.userRepository = userRepository;
        this.storeService = storeService;
        this.userService = userService;
        this.busService = busService;
        this.routeService = routeService;
        this.journeyService = journeyService;
        this.reservationService = reservationService;
        this.publicBookingService = publicBookingService;
        this.properties = properties;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByUsernameIgnoreCase("admin")) {
            log.info("Dev seed skipped: data already present");
            return;
        }
        String password = properties.seed().password();
        log.warn("Seeding DEVELOPMENT data (users admin / manager / user). Never enable in production.");

        // ---------------------------------------------------------------- offices and people
        StoreResponse shkoder = storeService.create(new StoreRequest("SHK", "Beko Travel Shkodër",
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
        BusResponse coachItOut = coach("AA-101-BK", "Beko Express 1", shkoder);
        BusResponse coachItRet = coach("AA-102-BK", "Beko Express 2", shkoder);
        BusResponse coachFrOut = coach("AA-103-BK", "Beko Express 3", shkoder);
        BusResponse coachFrRet = coach("AA-104-BK", "Beko Express 4", shkoder);
        BusResponse minibus = busService.create(new BusRequest("AC-789-BK", "Beko Shuttle", BusType.MINIBUS, 16,
                shkoder.id(), new SeatLayoutRequest(4, 4, 2)));

        // ---------------------------------------------------------------- network
        RouteResponse itOut = route("IT-OUT", "Shqipëri → Itali", concat(ALBANIA, ITALY));
        RouteResponse itRet = route("IT-RET", "Itali → Shqipëri", reversed(concat(ALBANIA, ITALY)));
        RouteResponse frOut = route("FR-OUT", "Shqipëri → Francë", concat(ALBANIA, FRANCE));
        RouteResponse frRet = route("FR-RET", "Francë → Shqipëri", reversed(concat(ALBANIA, FRANCE)));

        // ---------------------------------------------------------------- weekly departures
        LocalDate today = LocalDate.now(clock.withZone(TIRANE));
        JourneyResponse firstItaly = null;
        for (int day = 1; day <= WEEKS_AHEAD * 7; day++) {
            LocalDate date = today.plusDays(day);
            DayOfWeek dow = date.getDayOfWeek();
            if (dow == DayOfWeek.MONDAY || dow == DayOfWeek.THURSDAY) {
                JourneyResponse j = journey(itOut, coachItOut, shkoder, date, LocalTime.of(7, 0), "80.00");
                firstItaly = firstItaly == null ? j : firstItaly;
            }
            if (dow == DayOfWeek.WEDNESDAY || dow == DayOfWeek.SATURDAY) {
                journey(itRet, coachItRet, shkoder, date, LocalTime.of(8, 0), "80.00");
            }
            if (dow == DayOfWeek.TUESDAY) {
                journey(frOut, coachFrOut, shkoder, date, LocalTime.of(7, 0), "120.00");
            }
            if (dow == DayOfWeek.FRIDAY) {
                journey(frRet, coachFrRet, shkoder, date, LocalTime.of(8, 0), "120.00");
            }
        }
        // Departs soon: useful for trying check-in.
        Instant soon = Instant.now(clock).plus(Duration.ofHours(3)).truncatedTo(ChronoUnit.MINUTES);
        journeyService.create(new JourneyRequest(itOut.id(), minibus.id(), shkoder.id(), soon,
                soon.plus(Duration.ofMinutes(durationMinutes(itOut))), new BigDecimal("80.00"), "EUR"));

        // ---------------------------------------------------------------- sample bookings
        if (firstItaly != null) {
            List<JourneySeatResponse> seats = journeyService.getSeatMap(firstItaly.id()).seats();
            AuthenticatedUser asCustomer = new AuthenticatedUser(customer.id(), customer.username(),
                    Set.of(RoleName.USER), Set.of(Permissions.RESERVATION_CREATE));
            reservationService.create(asCustomer, new CreateReservationRequest(firstItaly.id(),
                    List.of(new PassengerRequest("Ulsi", "User", "user@example.com", "+355 69 000 0000", null),
                            new PassengerRequest("Era", "User", null, null, null)),
                    List.of(seats.get(0).seatId(), seats.get(1).seatId()), null));
            // A website booking waiting for WhatsApp confirmation, so the admin panel has a hold to confirm.
            publicBookingService.createHold(new PublicReservationRequest(firstItaly.id(), null, null,
                    List.of(new PublicPassengerRequest("Arta", "Hoxha")), "Arta Hoxha", "+355 69 111 2233", null,
                    "Seeded website booking"));
        }
        log.info("Dev seed complete");
    }

    private BusResponse coach(String registration, String name, StoreResponse store) {
        return busService.create(new BusRequest(registration, name, BusType.STANDARD, 52, store.id(),
                new SeatLayoutRequest(13, 4, 2)));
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

    private JourneyResponse journey(RouteResponse route, BusResponse bus, StoreResponse store, LocalDate date,
                                    LocalTime time, String price) {
        Instant departure = date.atTime(time).atZone(TIRANE).toInstant();
        return journeyService.create(new JourneyRequest(route.id(), bus.id(), store.id(), departure,
                departure.plus(Duration.ofMinutes(durationMinutes(route))), new BigDecimal(price), "EUR"));
    }

    private static int durationMinutes(RouteResponse route) {
        return route.stops().stream()
                .map(s -> s.arrivalOffsetMinutes() == null ? 0 : s.arrivalOffsetMinutes())
                .max(Integer::compare).orElse(60);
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
