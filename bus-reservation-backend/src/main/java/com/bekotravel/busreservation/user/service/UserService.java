package com.bekotravel.busreservation.user.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.auth.dto.RegisterRequest;
import com.bekotravel.busreservation.auth.service.RefreshTokenService;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.UserNotFoundException;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.permission.service.PermissionService;
import com.bekotravel.busreservation.role.service.RoleService;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import com.bekotravel.busreservation.store.service.StoreService;
import com.bekotravel.busreservation.user.dto.AdminUpdateUserRequest;
import com.bekotravel.busreservation.user.dto.ChangePasswordRequest;
import com.bekotravel.busreservation.user.dto.CreateUserRequest;
import com.bekotravel.busreservation.user.dto.CurrentUserResponse;
import com.bekotravel.busreservation.user.dto.UpdateProfileRequest;
import com.bekotravel.busreservation.user.dto.UserResponse;
import com.bekotravel.busreservation.user.dto.UserRoleRequest;
import com.bekotravel.busreservation.user.entity.User;
import com.bekotravel.busreservation.user.entity.UserStatus;
import com.bekotravel.busreservation.user.mapper.UserMapper;
import com.bekotravel.busreservation.user.repository.UserRepository;
import jakarta.persistence.criteria.Join;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class UserService {

    private static final String ENTITY = "USER";

    private final UserRepository userRepository;
    private final RoleService roleService;
    private final PermissionService permissionService;
    private final StoreService storeService;
    private final StoreAccessService storeAccessService;
    private final RefreshTokenService refreshTokenService;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final UserMapper mapper;

    public UserService(UserRepository userRepository, RoleService roleService, PermissionService permissionService,
                       StoreService storeService, StoreAccessService storeAccessService,
                       RefreshTokenService refreshTokenService, PasswordEncoder passwordEncoder,
                       AuditService auditService, UserMapper mapper) {
        this.userRepository = userRepository;
        this.roleService = roleService;
        this.permissionService = permissionService;
        this.storeService = storeService;
        this.storeAccessService = storeAccessService;
        this.refreshTokenService = refreshTokenService;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.mapper = mapper;
    }

    // ---------------------------------------------------------------- self service

    public CurrentUserResponse getCurrentUser(UUID userId) {
        User user = userRepository.findByIdWithRoles(userId).orElseThrow(UserNotFoundException::new);
        return mapper.toCurrentUser(user, permissionService.effectivePermissions(user.getRoles()),
                storeAccessService.assignedStoreIds(userId));
    }

    @Transactional
    public CurrentUserResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = userRepository.findByIdWithRoles(userId).orElseThrow(UserNotFoundException::new);
        UserResponse before = toResponse(user);
        ensureEmailAvailable(request.email(), userId);
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setEmail(request.email().trim());
        user.setPreferredLanguage(request.preferredLanguage());
        user.setPreferredTheme(request.preferredTheme());
        userRepository.flush();
        auditService.record(AuditAction.USER_UPDATED, ENTITY, userId, before, toResponse(user));
        return getCurrentUser(userId);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId).orElseThrow(UserNotFoundException::new);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        refreshTokenService.revokeAll(userId);
        auditService.record(AuditAction.PASSWORD_CHANGED, ENTITY, userId, null);
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        ensureUsernameAvailable(request.username());
        ensureEmailAvailable(request.email(), null);
        User user = newUser(request.username(), request.email(), request.password(), request.firstName(),
                request.lastName(), request.preferredLanguage());
        user.replaceRole(roleService.getByName(RoleName.USER));
        userRepository.saveAndFlush(user);
        UserResponse response = toResponse(user);
        auditService.recordAs(user.getId(), AuditAction.USER_REGISTERED, ENTITY, user.getId(), null, response);
        return response;
    }

    // ---------------------------------------------------------------- administration

    public PageResponse<UserResponse> list(UserStatus status, RoleName role, String query, Pageable pageable) {
        Specification<User> spec = (root, q, cb) -> cb.conjunction();
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (role != null) {
            spec = spec.and((root, q, cb) -> {
                Join<Object, Object> roles = root.join("roles");
                return cb.equal(roles.get("name"), role);
            });
        }
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("username")), like),
                    cb.like(cb.lower(root.get("email")), like),
                    cb.like(cb.lower(root.get("firstName")), like),
                    cb.like(cb.lower(root.get("lastName")), like)));
        }
        return PageResponse.of(userRepository.findAll(spec, pageable), this::toResponse);
    }

    public UserResponse get(UUID id) {
        return toResponse(userRepository.findByIdWithRoles(id).orElseThrow(UserNotFoundException::new));
    }

    @Transactional
    public UserResponse create(CreateUserRequest request) {
        ensureUsernameAvailable(request.username());
        ensureEmailAvailable(request.email(), null);
        validateStoreAssignment(request.role(), request.storeIds(), false);
        User user = newUser(request.username(), request.email(), request.password(), request.firstName(),
                request.lastName(), request.preferredLanguage());
        user.replaceRole(roleService.getByName(request.role()));
        userRepository.saveAndFlush(user);
        if (request.role() == RoleName.STORE_MANAGER) {
            storeService.replaceManagerAssignments(user.getId(), request.storeIds());
        }
        UserResponse response = toResponse(user);
        auditService.record(AuditAction.USER_CREATED, ENTITY, user.getId(), response);
        return response;
    }

    @Transactional
    public UserResponse update(UUID id, AdminUpdateUserRequest request) {
        User user = userRepository.findByIdWithRoles(id).orElseThrow(UserNotFoundException::new);
        UserResponse before = toResponse(user);
        ensureEmailAvailable(request.email(), id);
        user.setEmail(request.email().trim());
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setPreferredLanguage(request.preferredLanguage());
        user.setPreferredTheme(request.preferredTheme());
        if (request.storeIds() != null) {
            RoleName role = user.hasRole(RoleName.STORE_MANAGER) ? RoleName.STORE_MANAGER : null;
            validateStoreAssignment(role, request.storeIds(), true);
            storeService.replaceManagerAssignments(id, request.storeIds());
        }
        userRepository.flush();
        UserResponse after = toResponse(user);
        auditService.record(AuditAction.USER_UPDATED, ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public UserResponse changeStatus(AuthenticatedUser actor, UUID id, UserStatus status) {
        if (actor.id().equals(id)) {
            throw new BusinessException(ErrorCode.CANNOT_MODIFY_OWN_ACCOUNT);
        }
        User user = userRepository.findByIdWithRoles(id).orElseThrow(UserNotFoundException::new);
        UserStatus previous = user.getStatus();
        user.setStatus(status);
        if (status == UserStatus.ACTIVE) {
            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
        } else {
            refreshTokenService.revokeAll(id);
        }
        AuditAction action = status == UserStatus.INACTIVE ? AuditAction.USER_DEACTIVATED
                : AuditAction.USER_STATUS_CHANGED;
        auditService.record(action, ENTITY, id, Map.of("status", previous), Map.of("status", status));
        return toResponse(user);
    }

    @Transactional
    public UserResponse changeRole(AuthenticatedUser actor, UUID id, UserRoleRequest request) {
        if (actor.id().equals(id)) {
            throw new BusinessException(ErrorCode.CANNOT_MODIFY_OWN_ACCOUNT);
        }
        User user = userRepository.findByIdWithRoles(id).orElseThrow(UserNotFoundException::new);
        validateStoreAssignment(request.role(), request.storeIds(), false);
        Set<RoleName> previous = user.roleNames();
        user.replaceRole(roleService.getByName(request.role()));
        storeService.replaceManagerAssignments(id,
                request.role() == RoleName.STORE_MANAGER ? request.storeIds() : Set.of());
        // Force re-authentication so the new permissions are reflected in every client.
        refreshTokenService.revokeAll(id);
        userRepository.flush();
        auditService.record(AuditAction.USER_ROLE_CHANGED, ENTITY, id,
                Map.of("roles", previous), Map.of("roles", user.roleNames(), "storeIds",
                        request.storeIds() == null ? Set.of() : request.storeIds()));
        return toResponse(user);
    }

    // ---------------------------------------------------------------- helpers

    private User newUser(String username, String email, String rawPassword, String firstName, String lastName,
                         String language) {
        User user = new User();
        user.setUsername(username.trim());
        user.setEmail(email.trim());
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setFirstName(firstName.trim());
        user.setLastName(lastName.trim());
        user.setStatus(UserStatus.ACTIVE);
        if (language != null) {
            user.setPreferredLanguage(language);
        }
        return user;
    }

    private void validateStoreAssignment(RoleName role, Set<UUID> storeIds, boolean allowEmpty) {
        boolean hasStores = storeIds != null && !storeIds.isEmpty();
        if (role != RoleName.STORE_MANAGER && hasStores) {
            throw new BusinessException(ErrorCode.INVALID_ROLE_ASSIGNMENT);
        }
        if (role == RoleName.STORE_MANAGER && !hasStores && !allowEmpty) {
            throw new BusinessException(ErrorCode.INVALID_ROLE_ASSIGNMENT);
        }
        if (hasStores) {
            storeIds.forEach(storeService::getActiveEntity);
        }
    }

    private void ensureUsernameAvailable(String username) {
        if (userRepository.existsByUsernameIgnoreCase(username.trim())) {
            throw new BusinessException(ErrorCode.USERNAME_ALREADY_EXISTS);
        }
    }

    private void ensureEmailAvailable(String email, UUID excludeId) {
        boolean taken = excludeId == null
                ? userRepository.existsByEmailIgnoreCase(email.trim())
                : userRepository.existsByEmailIgnoreCaseAndIdNot(email.trim(), excludeId);
        if (taken) {
            throw new BusinessException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }
    }

    private UserResponse toResponse(User user) {
        Set<UUID> storeIds = user.hasRole(RoleName.STORE_MANAGER)
                ? storeAccessService.assignedStoreIds(user.getId()) : Set.of();
        return mapper.toResponse(user, storeIds);
    }
}
