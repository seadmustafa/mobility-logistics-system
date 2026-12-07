package com.bekotravel.busreservation.reservation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PublicLookupRequest(@NotBlank @Size(max = 30) String reservationNumber,
                                  @NotBlank @Size(max = 30) String phone) {
}
