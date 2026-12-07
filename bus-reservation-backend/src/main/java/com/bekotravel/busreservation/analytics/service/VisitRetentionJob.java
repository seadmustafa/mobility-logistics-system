package com.bekotravel.busreservation.analytics.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Deletes page views older than {@code app.analytics.retention}, every night at 03:30. */
@Slf4j
@Component
public class VisitRetentionJob {

    private final VisitService visitService;

    public VisitRetentionJob(VisitService visitService) {
        this.visitService = visitService;
    }

    @Scheduled(cron = "0 30 3 * * *", zone = "Europe/Tirane")
    public void purge() {
        int deleted = visitService.purgeOld();
        if (deleted > 0) {
            log.info("Deleted {} page view(s) past the retention period", deleted);
        }
    }
}
