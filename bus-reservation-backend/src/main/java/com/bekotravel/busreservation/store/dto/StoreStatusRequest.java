package com.bekotravel.busreservation.store.dto;

import com.bekotravel.busreservation.store.entity.StoreStatus;
import jakarta.validation.constraints.NotNull;

public record StoreStatusRequest(@NotNull StoreStatus status) {
}
