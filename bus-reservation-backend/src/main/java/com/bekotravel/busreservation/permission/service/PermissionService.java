package com.bekotravel.busreservation.permission.service;

import com.bekotravel.busreservation.role.entity.Role;
import com.bekotravel.busreservation.permission.entity.Permission;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.Set;
import java.util.stream.Collectors;

/** Resolves the effective permission set of a set of roles. */
@Service
public class PermissionService {

    public Set<String> effectivePermissions(Collection<Role> roles) {
        return roles.stream()
                .flatMap(role -> role.getPermissions().stream())
                .map(Permission::getName)
                .collect(Collectors.toUnmodifiableSet());
    }
}
