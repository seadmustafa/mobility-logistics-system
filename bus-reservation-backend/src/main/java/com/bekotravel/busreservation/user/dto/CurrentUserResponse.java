package com.bekotravel.busreservation.user.dto;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.user.entity.Theme;

import java.util.Set;
import java.util.UUID;

/** Profile of the authenticated user including effective permissions, for UI feature toggling. */
public record CurrentUserResponse(UUID id, String username, String email, String firstName, String lastName,
                                  Set<RoleName> roles, Set<String> permissions, Set<UUID> storeIds,
                                  String preferredLanguage, Theme preferredTheme) {
}
