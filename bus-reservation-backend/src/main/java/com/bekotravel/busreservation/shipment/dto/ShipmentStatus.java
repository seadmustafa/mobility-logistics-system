package com.bekotravel.busreservation.shipment.dto;

import java.util.Set;

/**
 * Life cycle of a shipment: a website request is REQUESTED until the office weighs and accepts it; a parcel
 * taken at the counter starts ACCEPTED. It then travels (IN_TRANSIT) and is DELIVERED, or is CANCELLED before it
 * leaves.
 */
public enum ShipmentStatus {
    REQUESTED, ACCEPTED, IN_TRANSIT, DELIVERED, CANCELLED;

    public boolean canMoveTo(ShipmentStatus next) {
        return switch (this) {
            case REQUESTED -> Set.of(ACCEPTED, CANCELLED).contains(next);
            case ACCEPTED -> Set.of(IN_TRANSIT, CANCELLED).contains(next);
            case IN_TRANSIT -> next == DELIVERED;
            case DELIVERED, CANCELLED -> false;
        };
    }

    /** Weight, price and addresses can change until the parcel leaves. */
    public boolean isEditable() {
        return this == REQUESTED || this == ACCEPTED;
    }
}
