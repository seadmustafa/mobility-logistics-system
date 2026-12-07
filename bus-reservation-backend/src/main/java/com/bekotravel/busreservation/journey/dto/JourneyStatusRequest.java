package com.bekotravel.busreservation.journey.dto;

import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import jakarta.validation.constraints.NotNull;

/** Operational transition (BOARDING, DEPARTED, COMPLETED). Use the cancel endpoint for CANCELLED. */
public record JourneyStatusRequest(@NotNull JourneyStatus status) {
}
