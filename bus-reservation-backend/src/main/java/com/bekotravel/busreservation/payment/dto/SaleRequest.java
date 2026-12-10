package com.bekotravel.busreservation.payment.dto;

import com.bekotravel.busreservation.payment.service.PaymentMethod;
import com.bekotravel.busreservation.reservation.dto.CreateReservationRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** A ticket sold at the counter: the booking and how it is paid, in one step. */
public record SaleRequest(@Valid @NotNull CreateReservationRequest reservation, @NotNull PaymentMethod paymentMethod) {
}
