package com.bekotravel.busreservation.bus.dto;

import com.bekotravel.busreservation.bus.entity.BusType;
import com.bekotravel.busreservation.bus.entity.SeatLayoutPreset;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/**
 * @param layout       optional (create only): generates a regular seat grid. Seats can also be added later.
 * @param layoutPreset optional (create only): generates the seats of a known vehicle instead of a grid
 */
public record BusRequest(
        @NotBlank @Size(max = 30) String registrationNumber,
        @NotBlank @Size(max = 100) String name,
        @NotNull BusType type,
        @NotNull @Min(1) @Max(120) Integer capacity,
        @NotNull UUID storeId,
        @Valid SeatLayoutRequest layout,
        SeatLayoutPreset layoutPreset) {

    /** A bus with a regular grid (or no seats yet). */
    public BusRequest(String registrationNumber, String name, BusType type, Integer capacity, UUID storeId,
                      SeatLayoutRequest layout) {
        this(registrationNumber, name, type, capacity, storeId, layout, null);
    }
}
