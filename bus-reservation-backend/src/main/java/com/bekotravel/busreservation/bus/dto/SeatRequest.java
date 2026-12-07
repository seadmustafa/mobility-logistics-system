package com.bekotravel.busreservation.bus.dto;

import com.bekotravel.busreservation.bus.entity.SeatPosition;
import com.bekotravel.busreservation.bus.entity.SeatStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SeatRequest(
        @NotBlank @Size(max = 10) @Pattern(regexp = "^[A-Za-z0-9-]+$") String seatNumber,
        @NotNull @Min(1) @Max(50) Integer rowNumber,
        @NotNull @Min(1) @Max(10) Integer columnNumber,
        @NotNull SeatPosition position,
        SeatStatus status) {
}
