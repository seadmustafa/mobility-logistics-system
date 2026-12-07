package com.bekotravel.busreservation.reservation.dto;

/** Contact of a website booking (null for staff and customer-account reservations). */
public record ContactInfo(String name, String phone, String email, String notes) {
}
