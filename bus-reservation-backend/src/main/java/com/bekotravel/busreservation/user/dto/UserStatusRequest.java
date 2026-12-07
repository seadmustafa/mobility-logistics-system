package com.bekotravel.busreservation.user.dto;

import com.bekotravel.busreservation.user.entity.UserStatus;
import jakarta.validation.constraints.NotNull;

public record UserStatusRequest(@NotNull UserStatus status) {
}
