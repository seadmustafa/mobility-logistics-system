package com.bekotravel.busreservation.common.security;

import java.util.Set;
import java.util.UUID;

/**
 * Principal stored in the SecurityContext. Built server-side from the database on every request;
 * nothing here is taken from client-supplied claims except the user id inside a verified token.
 */
public record AuthenticatedUser(UUID id, String username, Set<RoleName> roles, Set<String> permissions) {

    public boolean isAdmin() {
        return roles.contains(RoleName.ADMIN);
    }

    public boolean isStoreManager() {
        return roles.contains(RoleName.STORE_MANAGER);
    }

    public boolean hasPermission(String permission) {
        return permissions.contains(permission);
    }
}
