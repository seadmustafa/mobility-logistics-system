package com.bekotravel.busreservation.permission.repository;

import com.bekotravel.busreservation.permission.entity.Permission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface PermissionRepository extends JpaRepository<Permission, UUID> {
}
