package com.bekotravel.busreservation.checkin.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Size;

/** Provide either the printed ticket number or the scanned QR payload. */
public record CheckInRequest(@Size(max = 30) String ticketNumber, @Size(max = 100) String qrPayload) {

    @AssertTrue(message = "either ticketNumber or qrPayload is required")
    public boolean isIdentifierPresent() {
        return (ticketNumber != null && !ticketNumber.isBlank()) || (qrPayload != null && !qrPayload.isBlank());
    }
}
