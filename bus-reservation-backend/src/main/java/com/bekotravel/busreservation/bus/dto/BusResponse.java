package com.bekotravel.busreservation.bus.dto;

import com.bekotravel.busreservation.bus.entity.Bus;
import com.bekotravel.busreservation.bus.entity.BusStatus;
import com.bekotravel.busreservation.bus.entity.BusType;

import java.time.Instant;
import java.util.UUID;

public record BusResponse(UUID id, String registrationNumber, String name, BusType type, int capacity,
                          BusStatus status, UUID storeId, String storeCode, long seatCount,
                          Instant createdAt, Instant updatedAt) {

    public static BusResponse from(Bus bus, long seatCount) {
        return new BusResponse(bus.getId(), bus.getRegistrationNumber(), bus.getName(), bus.getType(),
                bus.getCapacity(), bus.getStatus(), bus.getStore().getId(), bus.getStore().getCode(), seatCount,
                bus.getCreatedAt(), bus.getUpdatedAt());
    }
}
