package com.bekotravel.busreservation.user.dto;

import com.bekotravel.busreservation.common.security.RoleName;
import jakarta.validation.constraints.NotNull;

import java.util.Set;
import java.util.UUID;

/** {@code storeIds} is required (non-empty) when assigning STORE_MANAGER. */
public record UserRoleRequest(@NotNull RoleName role, Set<UUID> storeIds) {
}
