package com.bekotravel.busreservation.journey.dto;

/**
 * SELECTED is reserved for a future short-lived seat-hold feature; the MVP backend never returns it
 * (it is a client-side state until the reservation is created).
 */
public enum SeatAvailability {
    AVAILABLE, SELECTED, RESERVED, BLOCKED
}
