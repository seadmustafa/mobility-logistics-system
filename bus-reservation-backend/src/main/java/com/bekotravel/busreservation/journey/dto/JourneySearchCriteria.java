package com.bekotravel.busreservation.journey.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * @param date travel date in the business time zone (Europe/Tirane by default)
 */
public record JourneySearchCriteria(String origin, String destination, LocalDate date, Integer passengers,
                                    BigDecimal minimumPrice, BigDecimal maximumPrice) {
}
