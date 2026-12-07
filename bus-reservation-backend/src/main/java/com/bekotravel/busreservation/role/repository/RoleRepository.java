package com.bekotravel.busreservation.role.repository;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.role.entity.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface RoleRepository extends JpaRepository<Role, UUID> {

    Optional<Role> findByName(RoleName name);
}
