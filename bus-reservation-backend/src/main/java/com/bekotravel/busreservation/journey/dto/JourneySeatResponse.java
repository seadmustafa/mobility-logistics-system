package com.bekotravel.busreservation.journey.dto;

import com.bekotravel.busreservation.bus.entity.SeatPosition;

import java.util.UUID;

public record JourneySeatResponse(UUID seatId, String seatNumber, int rowNumber, int columnNumber,
                                  SeatPosition position, SeatAvailability status) {
}
