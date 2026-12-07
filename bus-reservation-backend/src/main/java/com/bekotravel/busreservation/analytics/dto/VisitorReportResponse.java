package com.bekotravel.busreservation.analytics.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Website visitor statistics for the staff dashboard. A "visitor" is a distinct visitor on one day (the
 * visitor hash changes every day), so totals over several days add up daily visitors.
 *
 * @param today       today's visitors and page views (Albanian time)
 * @param lastDays    the last 10 days including today, oldest first, days without visits included
 * @param last30Days  totals of the last 30 days including today
 * @param countries   visitors per country over the last 30 days, most first (country null = unknown)
 * @param topPages    most viewed pages over the last 30 days
 * @param devices     visitors per device type over the last 30 days
 */
public record VisitorReportResponse(Day today, List<Day> lastDays, Period last30Days, List<CountryCount> countries,
                                    List<PageCount> topPages, List<DeviceCount> devices) {

    public record Day(LocalDate date, long visitors, long pageViews) {
    }

    public record Period(LocalDate from, LocalDate to, long visitors, long pageViews) {
    }

    public record CountryCount(String country, long visitors) {
    }

    public record PageCount(String path, long views) {
    }

    public record DeviceCount(String device, long visitors) {
    }
}
