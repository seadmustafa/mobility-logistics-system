package com.bekotravel.busreservation.bus.dto;

import com.bekotravel.busreservation.bus.entity.BusSeat;
import com.bekotravel.busreservation.bus.entity.SeatPosition;
import com.bekotravel.busreservation.bus.entity.SeatStatus;

import java.util.UUID;

public record SeatResponse(UUID id, String seatNumber, int rowNumber, int columnNumber, SeatPosition position,
                           SeatStatus status) {

    public static SeatResponse from(BusSeat s) {
        return new SeatResponse(s.getId(), s.getSeatNumber(), s.getRowNumber(), s.getColumnNumber(),
                s.getPosition(), s.getStatus());
    }
}
