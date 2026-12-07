package com.bekotravel.busreservation.reservation.validation;

import com.bekotravel.busreservation.common.exception.UnauthorizedReservationAccessException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.security.Permissions;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Resource-level authorization for reservations (who may see / cancel THIS reservation).
 * <ul>
 *   <li>ADMIN: every reservation;</li>
 *   <li>STORE_MANAGER: reservations of journeys run by one of their assigned stores;</li>
 *   <li>owner: own reservations (RESERVATION_VIEW_SELF / RESERVATION_CANCEL_SELF).</li>
 * </ul>
 */
@Component
public class ReservationAccessPolicy {

    private final StoreAccessService storeAccessService;

    public ReservationAccessPolicy(StoreAccessService storeAccessService) {
        this.storeAccessService = storeAccessService;
    }

    public void assertCanView(AuthenticatedUser actor, Reservation reservation) {
        if (!canAccess(actor, reservation, Permissions.RESERVATION_VIEW, Permissions.RESERVATION_VIEW_SELF)) {
            throw new UnauthorizedReservationAccessException();
        }
    }

    /** @return true when the actor cancels with staff rights (no customer deadline). */
    public boolean assertCanCancel(AuthenticatedUser actor, Reservation reservation) {
        if (hasStaffAccess(actor, reservation, Permissions.RESERVATION_CANCEL)) {
            return true;
        }
        if (isOwner(actor, reservation) && actor.hasPermission(Permissions.RESERVATION_CANCEL_SELF)) {
            return false;
        }
        throw new UnauthorizedReservationAccessException();
    }

    /** Confirming or extending a website hold: staff with RESERVATION_CONFIRM, scoped to their stores. */
    public void assertCanConfirm(AuthenticatedUser actor, Reservation reservation) {
        if (!hasStaffAccess(actor, reservation, Permissions.RESERVATION_CONFIRM)) {
            throw new UnauthorizedReservationAccessException();
        }
    }

    /** Recording a payment (fiscal receipt): staff with PAYMENT_RECORD, scoped to their stores. */
    public void assertCanTakePayment(AuthenticatedUser actor, Reservation reservation) {
        if (!hasStaffAccess(actor, reservation, Permissions.PAYMENT_RECORD)) {
            throw new UnauthorizedReservationAccessException();
        }
    }

    private boolean canAccess(AuthenticatedUser actor, Reservation reservation, String staffPermission,
                              String selfPermission) {
        return hasStaffAccess(actor, reservation, staffPermission)
                || (isOwner(actor, reservation) && actor.hasPermission(selfPermission));
    }

    private boolean hasStaffAccess(AuthenticatedUser actor, Reservation reservation, String permission) {
        if (!actor.hasPermission(permission)) {
            return false;
        }
        if (actor.isAdmin()) {
            return true;
        }
        UUID storeId = reservation.getJourney().getStore().getId();
        return actor.isStoreManager() && storeAccessService.canAccessStore(actor, storeId);
    }

    private static boolean isOwner(AuthenticatedUser actor, Reservation reservation) {
        return reservation.isOwnedBy(actor.id());
    }
}
