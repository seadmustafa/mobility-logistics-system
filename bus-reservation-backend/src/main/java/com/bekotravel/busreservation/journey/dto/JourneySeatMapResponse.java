package com.bekotravel.busreservation.journey.dto;

import java.util.List;
import java.util.UUID;

public record JourneySeatMapResponse(UUID journeyId, int rows, int columns, int availableSeats,
                                     List<JourneySeatResponse> seats) {
}
