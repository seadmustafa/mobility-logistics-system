package com.bekotravel.busreservation.journey.schedule;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Every week (Thursday 14:50 Central European Time by default) creates the departures of the next
 * {@code app.timetable.days-ahead} days, so there are always at least two weeks on sale. Existing departures
 * are skipped: the first week, created by the previous run, is left as it is and the second one is added.
 * It also runs once at start-up, so a deployment or a missed Thursday never leaves a gap.
 */
@Slf4j
@Component
@ConditionalOnProperty(prefix = "app.timetable", name = "enabled", havingValue = "true")
public class TimetableJob {

    private final TimetablePlanner planner;
    private final TimetableProperties timetable;

    public TimetableJob(TimetablePlanner planner, TimetableProperties timetable) {
        this.planner = planner;
        this.timetable = timetable;
    }

    @Scheduled(cron = "${app.timetable.cron}", zone = "${app.timetable.zone}")
    public void weekly() {
        run();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        if (timetable.runOnStartup()) {
            run();
        }
    }

    private void run() {
        try {
            planner.planAhead();
        } catch (RuntimeException e) {
            // A failed run must not stop the application; the next run tries again.
            log.error("Timetable run failed", e);
        }
    }
}
