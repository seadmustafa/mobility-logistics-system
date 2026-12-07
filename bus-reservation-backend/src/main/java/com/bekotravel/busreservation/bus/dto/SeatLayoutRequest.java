package com.bekotravel.busreservation.bus.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Regular grid generator: seats are numbered "1A", "1B", ... per row.
 *
 * @param aisleAfterColumn the aisle runs between this column and the next (e.g. 2 for a 2+2 layout)
 */
public record SeatLayoutRequest(
        @NotNull @Min(1) @Max(30) Integer rows,
        @NotNull @Min(1) @Max(6) Integer columns,
        @Min(1) @Max(5) Integer aisleAfterColumn) {
}
