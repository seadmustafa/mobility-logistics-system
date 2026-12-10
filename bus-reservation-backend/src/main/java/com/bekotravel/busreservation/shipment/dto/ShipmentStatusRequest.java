package com.bekotravel.busreservation.shipment.dto;

import jakarta.validation.constraints.NotNull;

public record ShipmentStatusRequest(@NotNull ShipmentStatus status) {
}
