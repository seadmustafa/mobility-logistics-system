package com.bekotravel.busreservation.bus.dto;

import com.bekotravel.busreservation.bus.entity.BusStatus;
import jakarta.validation.constraints.NotNull;

public record BusStatusRequest(@NotNull BusStatus status) {
}
