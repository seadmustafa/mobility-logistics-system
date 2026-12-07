package com.bekotravel.busreservation.auth.dto;

import jakarta.validation.constraints.Size;

/**
 * @param refreshToken    the refresh token of this session to revoke
 * @param allSessions     when true, every refresh token of the user is revoked
 */
public record LogoutRequest(@Size(max = 200) String refreshToken, Boolean allSessions) {

    @Override
    public String toString() {
        return "LogoutRequest[allSessions=" + allSessions + "]";
    }
}
