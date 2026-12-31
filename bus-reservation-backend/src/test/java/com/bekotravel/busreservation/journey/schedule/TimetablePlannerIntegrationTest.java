package com.bekotravel.busreservation.journey.schedule;

import com.bekotravel.busreservation.bus.dto.BusResponse;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.journey.service.JourneyService;
import com.bekotravel.busreservation.route.dto.RouteResponse;
import com.bekotravel.busreservation.store.dto.StoreResponse;
import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class TimetablePlannerIntegrationTest extends AbstractIntegrationTest {

    private static final ZoneId TIRANE = ZoneId.of("Europe/Tirane");

    @Autowired
    JourneyService journeyService;
    @Autowired
    AppProperties appProperties;
    @Autowired
    Clock clock;

    StoreResponse store;
    BusResponse bus;
    RouteResponse route;

    @BeforeEach
    void setUp() {
        store = testData.store();
        bus = testData.bus(store.id(), 4, 4);
        route = testData.route();
    }

    private TimetablePlanner planner(String vehicle, Set<DayOfWeek> days) {
        TimetableProperties.Line line = new TimetableProperties.Line(route.code(), LocalTime.of(18, 0),
                new BigDecimal("70.00"), vehicle, days);
        TimetableProperties props = new TimetableProperties(true, "0 50 14 * * THU", "Europe/Paris", 14, false,
                store.code(), List.of(line));
        return new TimetablePlanner(props, journeyService, jdbcTemplate, appProperties, clock);
    }

    private List<Timestamp> departures() {
        return jdbcTemplate.queryForList(
                "SELECT departure_time FROM journeys WHERE route_id = ? ORDER BY departure_time",
                Timestamp.class, route.id());
    }

    @Test
    void createsTwoWeeksAtTheTimetableHourAndNeverDuplicates() {
        TimetablePlanner planner = planner(bus.registrationNumber(), null);

        TimetablePlanner.Result first = planner.planAhead();
        assertThat(first.created()).isBetween(13, 14); // today's 18:00 may already be too close
        assertThat(first.failed()).isZero();
        List<Timestamp> created = departures();
        assertThat(created).hasSize(first.created())
                .allSatisfy(t -> assertThat(t.toInstant().atZone(TIRANE).toLocalTime()).isEqualTo(LocalTime.of(18, 0)));

        Integer minutes = jdbcTemplate.queryForObject(
                "SELECT MAX(arrival_offset_minutes) FROM route_stops WHERE route_id = ?", Integer.class, route.id());
        Timestamp firstArrival = jdbcTemplate.queryForObject(
                "SELECT arrival_time FROM journeys WHERE route_id = ? ORDER BY departure_time LIMIT 1",
                Timestamp.class, route.id());
        assertThat(Duration.between(created.get(0).toInstant(), firstArrival.toInstant()))
                .isEqualTo(Duration.ofMinutes(minutes));

        // The next run (next week) keeps what is there and only adds what is missing.
        TimetablePlanner.Result second = planner.planAhead();
        assertThat(second.created()).isZero();
        assertThat(second.skippedExisting()).isEqualTo(first.created());
        assertThat(departures()).hasSize(first.created());
    }

    @Test
    void onlyOnTheDaysOfTheLine() {
        planner(bus.registrationNumber(), Set.of(DayOfWeek.MONDAY)).planAhead();
        assertThat(departures()).hasSizeBetween(1, 2)
                .allSatisfy(t -> assertThat(t.toInstant().atZone(TIRANE).getDayOfWeek()).isEqualTo(DayOfWeek.MONDAY));
    }

    @Test
    void withoutAVehicleTheLineIsSkipped() {
        TimetablePlanner.Result result = planner(null, null).planAhead(); // no earlier departure to copy from
        assertThat(result.created()).isZero();
        assertThat(departures()).isEmpty();
    }
}
