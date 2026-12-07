package com.bekotravel.busreservation.journey.entity;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/** Journey lifecycle. Allowed transitions are explicit; anything else is rejected. */
public enum JourneyStatus {
    SCHEDULED, BOARDING, DEPARTED, COMPLETED, CANCELLED;

    private static final Map<JourneyStatus, Set<JourneyStatus>> TRANSITIONS = Map.of(
            SCHEDULED, EnumSet.of(BOARDING, DEPARTED, CANCELLED),
            BOARDING, EnumSet.of(DEPARTED, CANCELLED),
            DEPARTED, EnumSet.of(COMPLETED),
            COMPLETED, EnumSet.noneOf(JourneyStatus.class),
            CANCELLED, EnumSet.noneOf(JourneyStatus.class));

    public boolean canTransitionTo(JourneyStatus target) {
        return TRANSITIONS.get(this).contains(target);
    }

    /** Statuses in which new reservations may be created (subject to the time cut-off). */
    public boolean acceptsReservations() {
        return this == SCHEDULED || this == BOARDING;
    }

    public static Set<JourneyStatus> searchable() {
        return EnumSet.of(SCHEDULED, BOARDING);
    }
}
