package com.bekotravel.busreservation.reservation.entity;

/** Channel a reservation was made through. */
public enum ReservationSource {
    /** Anonymous visitor on the public website (starts as a PENDING hold). */
    WEB,
    /** Customer with an account, booking for themselves. */
    CUSTOMER,
    /** Admin or store manager, at the office or by phone. */
    STAFF
}
