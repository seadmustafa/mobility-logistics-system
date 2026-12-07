package com.bekotravel.busreservation.reservation.notification;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/** Default notifier: writes a log line (phone masked). Replace with a real channel when needed. */
@Slf4j
@Component
public class LoggingReservationNotifier implements ReservationNotifier {

    @Override
    public void notify(ReservationNotification n) {
        log.info("notification type={} reservation={} passengers={} expiresAt={} phone={}", n.type(),
                n.reservationNumber(), n.passengers(), n.expiresAt(), mask(n.contactPhone()));
    }

    static String mask(String phone) {
        if (phone == null || phone.length() < 6) {
            return "***";
        }
        return phone.substring(0, 4) + "***" + phone.substring(phone.length() - 2);
    }
}
