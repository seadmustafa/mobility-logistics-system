package com.bekotravel.busreservation.role.service;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.role.entity.Role;
import com.bekotravel.busreservation.role.repository.RoleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class RoleService {

    private final RoleRepository roleRepository;

    public RoleService(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    public Role getByName(RoleName name) {
        return roleRepository.findByName(name)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_ROLE_ASSIGNMENT));
    }
}
