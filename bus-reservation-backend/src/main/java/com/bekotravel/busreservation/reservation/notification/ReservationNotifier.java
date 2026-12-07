package com.bekotravel.busreservation.reservation.notification;

/**
 * Outbound notifications about website bookings (port).
 * <p>
 * Today the customer starts the WhatsApp conversation themselves (click-to-chat from the confirmation
 * page), so the default implementation only logs. To send messages automatically, add an implementation
 * backed by the WhatsApp Business Cloud API (or SMS/email) as a {@code @Primary} bean; nothing in the
 * booking flow changes. Implementations must not throw: a failed notification never undoes a booking.
 */
public interface ReservationNotifier {

    void notify(ReservationNotification notification);
}
