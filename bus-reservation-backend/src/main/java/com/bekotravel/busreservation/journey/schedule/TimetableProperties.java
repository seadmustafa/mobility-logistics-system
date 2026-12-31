package com.bekotravel.busreservation.journey.schedule;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

/**
 * The regular timetable ({@code app.timetable}) that {@link TimetableJob} turns into departures ahead of time.
 *
 * @param enabled      false switches the job off (tests)
 * @param cron         when the job runs (Spring cron, six fields); default Thursday 14:50
 * @param zone         time zone of {@code cron}; default Europe/Paris, i.e. Central European Time (CET/CEST)
 * @param daysAhead    how many days, from today, must have their departures created on every run
 * @param runOnStartup also run once when the application starts, so a deployment or a missed Thursday never
 *                     leaves a gap
 * @param office       code of the office the departures belong to; empty: the office of the line's latest
 *                     departure, or the only active office
 * @param lines        one entry per route and direction
 */
@Validated
@ConfigurationProperties(prefix = "app.timetable")
public record TimetableProperties(boolean enabled,
                                  @NotBlank String cron,
                                  @NotBlank String zone,
                                  @Min(1) int daysAhead,
                                  boolean runOnStartup,
                                  String office,
                                  @Valid List<Line> lines) {

    public TimetableProperties {
        lines = lines == null ? List.of() : List.copyOf(lines);
    }

    /**
     * @param route     route code, e.g. DUR-VTM
     * @param departure departure time from the first stop, in the business time zone (Europe/Tirane); the
     *                  arrival comes from the route's stops
     * @param price     full-line fare in EUR (shorter trips are priced per stop)
     * @param vehicle   registration of the vehicle; empty: the vehicle of the line's latest departure
     * @param days      days of the week with a departure; empty: every day
     */
    public record Line(@NotBlank String route,
                       @NotNull LocalTime departure,
                       @NotNull BigDecimal price,
                       String vehicle,
                       Set<DayOfWeek> days) {

        public Line {
            days = days == null || days.isEmpty() ? Set.of(DayOfWeek.values()) : Set.copyOf(days);
        }
    }
}
