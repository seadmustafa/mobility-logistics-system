package com.bekotravel.busreservation.store.dto;

import com.bekotravel.busreservation.store.entity.Store;
import com.bekotravel.busreservation.store.entity.StoreStatus;

import java.time.Instant;
import java.util.UUID;

public record StoreResponse(UUID id, String code, String name, String address, String city, String country,
                            String timezone, StoreStatus status, Instant createdAt, Instant updatedAt) {

    public static StoreResponse from(Store s) {
        return new StoreResponse(s.getId(), s.getCode(), s.getName(), s.getAddress(), s.getCity(), s.getCountry(),
                s.getTimezone(), s.getStatus(), s.getCreatedAt(), s.getUpdatedAt());
    }
}
