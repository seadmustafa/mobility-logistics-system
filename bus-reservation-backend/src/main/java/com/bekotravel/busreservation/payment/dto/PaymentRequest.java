package com.bekotravel.busreservation.payment.dto;

import com.bekotravel.busreservation.payment.service.PaymentMethod;
import jakarta.validation.constraints.NotNull;

/** Payment taken on board or at the office for a confirmed reservation. */
public record PaymentRequest(@NotNull PaymentMethod method) {
}
