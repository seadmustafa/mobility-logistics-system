package com.bekotravel.busreservation.user.mapper;

import com.bekotravel.busreservation.user.dto.CurrentUserResponse;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.bekotravel.busreservation.user.entity.User;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.UUID;

@Component
public class UserMapper {

    public UserResponse toResponse(User u, Set<UUID> storeIds) {
        return new UserResponse(u.getId(), u.getUsername(), u.getEmail(), u.getFirstName(), u.getLastName(),
                u.getStatus(), u.roleNames(), storeIds, u.getPreferredLanguage(), u.getPreferredTheme(),
                u.getLastLoginAt(), u.getCreatedAt(), u.getUpdatedAt());
    }

    public CurrentUserResponse toCurrentUser(User u, Set<String> permissions, Set<UUID> storeIds) {
        return new CurrentUserResponse(u.getId(), u.getUsername(), u.getEmail(), u.getFirstName(),
                u.getLastName(), u.roleNames(), permissions, storeIds, u.getPreferredLanguage(),
                u.getPreferredTheme());
    }
}
