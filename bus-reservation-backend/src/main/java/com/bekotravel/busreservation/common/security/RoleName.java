package com.bekotravel.busreservation.common.security;

public enum RoleName {
    ADMIN, STORE_MANAGER, USER;

    public String authority() {
        return "ROLE_" + name();
    }
}
