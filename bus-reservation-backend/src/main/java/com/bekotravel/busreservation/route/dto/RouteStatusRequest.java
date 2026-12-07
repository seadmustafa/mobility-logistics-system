package com.bekotravel.busreservation.route.dto;

import com.bekotravel.busreservation.route.entity.RouteStatus;
import jakarta.validation.constraints.NotNull;

public record RouteStatusRequest(@NotNull RouteStatus status) {
}
