package com.bekotravel.busreservation.reservation.notification;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;

/** Hands committed reservation events to every notifier; a failing notifier is logged and skipped. */
@Slf4j
@Component
public class ReservationNotificationListener {

    private final List<ReservationNotifier> notifiers;

    public ReservationNotificationListener(List<ReservationNotifier> notifiers) {
        this.notifiers = notifiers;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onReservationEvent(ReservationNotification notification) {
        for (ReservationNotifier notifier : notifiers) {
            try {
                notifier.notify(notification);
            } catch (RuntimeException e) {
                log.warn("Notifier {} failed for reservation {}", notifier.getClass().getSimpleName(),
                        notification.reservationNumber(), e);
            }
        }
    }
}
