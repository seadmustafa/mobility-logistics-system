package com.bekotravel.busreservation.common.util;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** Half-open UTC instant range [from, to). */
public record DateRange(Instant from, Instant to) {

    /** Converts inclusive business-local dates into a UTC range. Nulls mean "unbounded". */
    public static DateRange ofLocalDates(LocalDate from, LocalDate to, ZoneId zone) {
        if (from != null && to != null && to.isBefore(from)) {
            throw new BusinessException(ErrorCode.INVALID_DATE_RANGE);
        }
        Instant start = from == null ? null : from.atStartOfDay(zone).toInstant();
        Instant end = to == null ? null : to.plusDays(1).atStartOfDay(zone).toInstant();
        return new DateRange(start, end);
    }
}
