package com.bekotravel.busreservation.reservation.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** Extends a hold by {@code minutes} from now (default: the configured hold duration). */
public record ExtendHoldRequest(@Min(5) @Max(1440) Integer minutes) {
}
