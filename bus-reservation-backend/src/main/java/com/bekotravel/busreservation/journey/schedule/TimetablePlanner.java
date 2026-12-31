package com.bekotravel.busreservation.journey.schedule;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.journey.dto.JourneyRequest;
import com.bekotravel.busreservation.journey.service.JourneyService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Creates the departures of the regular timetable for the coming days. Departures that already exist (same
 * route, same time, not cancelled) are left alone, so running it twice, or on overlapping weeks, never
 * creates duplicates. Each departure goes through {@link JourneyService#create}, with the same checks and
 * audit as one created in the staff panel.
 */
@Slf4j
@Service
public class TimetablePlanner {

    /** What a run did. */
    public record Result(int created, int skippedExisting, int failed) {
    }

    private final TimetableProperties timetable;
    private final JourneyService journeyService;
    private final JdbcTemplate jdbc;
    private final ZoneId businessZone;
    private final Duration bookingCutoff;
    private final Clock clock;

    public TimetablePlanner(TimetableProperties timetable, JourneyService journeyService, JdbcTemplate jdbc,
                            AppProperties properties, Clock clock) {
        this.timetable = timetable;
        this.journeyService = journeyService;
        this.jdbc = jdbc;
        this.businessZone = properties.booking().businessTimezone();
        this.bookingCutoff = properties.booking().bookingCutoff();
        this.clock = clock;
    }

    /** Departures from today to today + daysAhead - 1, in the business time zone. */
    public Result planAhead() {
        return plan(timetable.lines(), timetable.daysAhead());
    }

    Result plan(List<TimetableProperties.Line> lines, int daysAhead) {
        Instant now = Instant.now(clock);
        // Departures closer than the booking cut-off could not be sold any more: no point creating them.
        Instant earliest = now.plus(bookingCutoff);
        LocalDate today = LocalDate.ofInstant(now, businessZone);
        int created = 0;
        int existing = 0;
        int failed = 0;
        for (TimetableProperties.Line line : lines) {
            Optional<Plan> plan = resolve(line);
            if (plan.isEmpty()) {
                continue;
            }
            Plan p = plan.get();
            for (int day = 0; day < daysAhead; day++) {
                LocalDate date = today.plusDays(day);
                if (!line.days().contains(date.getDayOfWeek())) {
                    continue;
                }
                Instant departure = date.atTime(line.departure()).atZone(businessZone).toInstant();
                if (!departure.isAfter(earliest)) {
                    continue;
                }
                if (exists(p.routeId(), departure)) {
                    existing++;
                    continue;
                }
                try {
                    journeyService.create(new JourneyRequest(p.routeId(), p.busId(), p.storeId(), departure,
                            departure.plus(Duration.ofMinutes(p.minutes())), line.price(), "EUR"));
                    created++;
                } catch (BusinessException e) {
                    failed++;
                    log.warn("Timetable: {} on {} not created: {}", line.route(), date, e.getMessage());
                }
            }
        }
        log.info("Timetable: {} departures created, {} already there, {} failed ({} days ahead)", created,
                existing, failed, daysAhead);
        return new Result(created, existing, failed);
    }

    private record Plan(UUID routeId, UUID busId, UUID storeId, int minutes) {
    }

    /** Route, vehicle, office and duration of a line; empty (with a warning) when one of them is missing. */
    private Optional<Plan> resolve(TimetableProperties.Line line) {
        Optional<UUID> route = first("SELECT id FROM routes WHERE UPPER(code) = UPPER(?) AND status = 'ACTIVE'",
                line.route());
        if (route.isEmpty()) {
            log.warn("Timetable: route {} not found or not active, skipped", line.route());
            return Optional.empty();
        }
        UUID routeId = route.get();
        Optional<UUID> bus = isBlank(line.vehicle())
                ? first("""
                        SELECT j.bus_id FROM journeys j JOIN buses b ON b.id = j.bus_id
                        WHERE j.route_id = ? AND j.status <> 'CANCELLED' AND b.status = 'ACTIVE'
                        ORDER BY j.departure_time DESC LIMIT 1""", routeId)
                : first("SELECT id FROM buses WHERE UPPER(registration_number) = UPPER(?) AND status = 'ACTIVE'",
                        line.vehicle().trim());
        if (bus.isEmpty()) {
            log.warn("Timetable: no vehicle for {} (set its vehicle, or create one departure by hand), skipped",
                    line.route());
            return Optional.empty();
        }
        Optional<UUID> store = office(routeId);
        if (store.isEmpty()) {
            log.warn("Timetable: no office for {} (set app.timetable.office), skipped", line.route());
            return Optional.empty();
        }
        Integer minutes = jdbc.queryForObject(
                "SELECT COALESCE(MAX(arrival_offset_minutes), 60) FROM route_stops WHERE route_id = ?",
                Integer.class, routeId);
        return Optional.of(new Plan(routeId, bus.get(), store.get(), minutes == null ? 60 : minutes));
    }

    private Optional<UUID> office(UUID routeId) {
        if (!isBlank(timetable.office())) {
            return first("SELECT id FROM stores WHERE UPPER(code) = UPPER(?) AND status = 'ACTIVE'",
                    timetable.office().trim());
        }
        Optional<UUID> latest = first("""
                SELECT j.store_id FROM journeys j JOIN stores s ON s.id = j.store_id
                WHERE j.route_id = ? AND j.status <> 'CANCELLED' AND s.status = 'ACTIVE'
                ORDER BY j.departure_time DESC LIMIT 1""", routeId);
        if (latest.isPresent()) {
            return latest;
        }
        List<UUID> active = jdbc.query("SELECT id FROM stores WHERE status = 'ACTIVE'",
                (rs, i) -> rs.getObject(1, UUID.class));
        return active.size() == 1 ? Optional.of(active.get(0)) : Optional.empty();
    }

    private boolean exists(UUID routeId, Instant departure) {
        Boolean found = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM journeys
                               WHERE route_id = ? AND departure_time = ? AND status <> 'CANCELLED')""",
                Boolean.class, routeId, Timestamp.from(departure));
        return Boolean.TRUE.equals(found);
    }

    private Optional<UUID> first(String sql, Object arg) {
        return jdbc.query(sql, (rs, i) -> rs.getObject(1, UUID.class), arg).stream().findFirst();
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
