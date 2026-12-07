package com.bekotravel.busreservation.reservation;

import com.bekotravel.busreservation.common.exception.UnauthorizedReservationAccessException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.security.Permissions;
import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.validation.ReservationAccessPolicy;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import com.bekotravel.busreservation.support.Fixtures;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReservationAccessPolicyTest {

    @Mock
    StoreAccessService storeAccessService;

    @InjectMocks
    ReservationAccessPolicy policy;

    private final UUID ownerId = UUID.randomUUID();
    private final Journey journey = Fixtures.journey(JourneyStatus.SCHEDULED, Instant.now().plusSeconds(86_400));
    private final Reservation reservation = Fixtures.reservation(journey, ReservationStatus.CONFIRMED, ownerId);

    @Test
    void ownerCanViewAndCancelAsCustomer() {
        AuthenticatedUser owner = user(ownerId, RoleName.USER, Permissions.RESERVATION_VIEW_SELF,
                Permissions.RESERVATION_CANCEL_SELF);
        assertThatCode(() -> policy.assertCanView(owner, reservation)).doesNotThrowAnyException();
        assertThat(policy.assertCanCancel(owner, reservation)).isFalse();
    }

    @Test
    void anotherUserIsDenied() {
        AuthenticatedUser stranger = user(UUID.randomUUID(), RoleName.USER, Permissions.RESERVATION_VIEW_SELF,
                Permissions.RESERVATION_CANCEL_SELF);
        assertThatThrownBy(() -> policy.assertCanView(stranger, reservation))
                .isInstanceOf(UnauthorizedReservationAccessException.class);
        assertThatThrownBy(() -> policy.assertCanCancel(stranger, reservation))
                .isInstanceOf(UnauthorizedReservationAccessException.class);
    }

    @Test
    void managerNeedsTheJourneysStore() {
        AuthenticatedUser manager = user(UUID.randomUUID(), RoleName.STORE_MANAGER, Permissions.RESERVATION_VIEW,
                Permissions.RESERVATION_CANCEL);
        when(storeAccessService.canAccessStore(any(), eq(journey.getStore().getId()))).thenReturn(false);
        assertThatThrownBy(() -> policy.assertCanView(manager, reservation))
                .isInstanceOf(UnauthorizedReservationAccessException.class);

        when(storeAccessService.canAccessStore(any(), eq(journey.getStore().getId()))).thenReturn(true);
        assertThatCode(() -> policy.assertCanView(manager, reservation)).doesNotThrowAnyException();
        assertThat(policy.assertCanCancel(manager, reservation)).isTrue();
    }

    @Test
    void adminHasFullAccess() {
        AuthenticatedUser admin = user(UUID.randomUUID(), RoleName.ADMIN, Permissions.RESERVATION_VIEW,
                Permissions.RESERVATION_CANCEL);
        assertThatCode(() -> policy.assertCanView(admin, reservation)).doesNotThrowAnyException();
        assertThat(policy.assertCanCancel(admin, reservation)).isTrue();
    }

    private static AuthenticatedUser user(UUID id, RoleName role, String... permissions) {
        return new AuthenticatedUser(id, "u", Set.of(role), Set.of(permissions));
    }
}
