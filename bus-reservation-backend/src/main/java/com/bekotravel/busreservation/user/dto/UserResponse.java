package com.bekotravel.busreservation.user.dto;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.user.entity.Theme;
import com.bekotravel.busreservation.user.entity.UserStatus;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

/** Public representation of a user. Never contains the password hash or lock bookkeeping. */
public record UserResponse(UUID id, String username, String email, String firstName, String lastName,
                           UserStatus status, Set<RoleName> roles, Set<UUID> storeIds,
                           String preferredLanguage, Theme preferredTheme, Instant lastLoginAt,
                           Instant createdAt, Instant updatedAt) {
}
