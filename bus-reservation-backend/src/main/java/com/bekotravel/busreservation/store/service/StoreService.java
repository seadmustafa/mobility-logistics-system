package com.bekotravel.busreservation.store.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.StoreNotFoundException;
import com.bekotravel.busreservation.common.response.ApiError;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.store.dto.StoreRequest;
import com.bekotravel.busreservation.store.dto.StoreResponse;
import com.bekotravel.busreservation.store.entity.Store;
import com.bekotravel.busreservation.store.entity.StoreStatus;
import com.bekotravel.busreservation.store.repository.StoreRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class StoreService {

    private static final String ENTITY = "STORE";

    private final StoreRepository storeRepository;
    private final StoreAccessService storeAccessService;
    private final AuditService auditService;

    public StoreService(StoreRepository storeRepository, StoreAccessService storeAccessService,
                        AuditService auditService) {
        this.storeRepository = storeRepository;
        this.storeAccessService = storeAccessService;
        this.auditService = auditService;
    }

    public PageResponse<StoreResponse> list(AuthenticatedUser user, StoreStatus status, String query,
                                            Pageable pageable) {
        Specification<Store> spec = (root, q, cb) -> cb.conjunction();
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(root.get("code")), like), cb.like(cb.lower(root.get("city")), like)));
        }
        var scope = storeAccessService.storeScope(user);
        if (scope.isPresent()) {
            Set<UUID> ids = scope.get();
            if (ids.isEmpty()) {
                return new PageResponse<>(List.of(), pageable.getPageNumber(), pageable.getPageSize(), 0, 0);
            }
            spec = spec.and((root, q, cb) -> root.get("id").in(ids));
        }
        return PageResponse.of(storeRepository.findAll(spec, pageable), StoreResponse::from);
    }

    public StoreResponse get(AuthenticatedUser user, UUID id) {
        Store store = getEntity(id);
        storeAccessService.assertCanAccessStore(user, id);
        return StoreResponse.from(store);
    }

    public Store getEntity(UUID id) {
        return storeRepository.findById(id).orElseThrow(StoreNotFoundException::new);
    }

    public Store getActiveEntity(UUID id) {
        Store store = getEntity(id);
        if (!store.isActive()) {
            throw new BusinessException(ErrorCode.STORE_NOT_ACTIVE);
        }
        return store;
    }

    @Transactional
    public StoreResponse create(StoreRequest request) {
        if (request.code() == null || request.code().isBlank()) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, List.of(
                    new ApiError.ErrorDetail("code", "NotBlank", "must not be blank")));
        }
        String code = request.code().trim().toUpperCase(Locale.ROOT);
        if (storeRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException(ErrorCode.STORE_CODE_ALREADY_EXISTS);
        }
        Store store = new Store();
        store.setCode(code);
        apply(store, request);
        storeRepository.saveAndFlush(store);
        StoreResponse response = StoreResponse.from(store);
        auditService.record(AuditAction.STORE_CREATED, ENTITY, store.getId(), response);
        return response;
    }

    @Transactional
    public StoreResponse update(UUID id, StoreRequest request) {
        Store store = getEntity(id);
        StoreResponse before = StoreResponse.from(store);
        apply(store, request);
        storeRepository.flush();
        StoreResponse after = StoreResponse.from(store);
        auditService.record(AuditAction.STORE_UPDATED, ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public StoreResponse changeStatus(UUID id, StoreStatus status) {
        Store store = getEntity(id);
        StoreStatus previous = store.getStatus();
        store.setStatus(status);
        storeRepository.flush();
        auditService.record(AuditAction.STORE_STATUS_CHANGED, ENTITY, id,
                Map.of("status", previous), Map.of("status", status));
        return StoreResponse.from(store);
    }

    /** Replaces all store assignments of a manager. */
    @Transactional
    public void replaceManagerAssignments(UUID userId, Collection<UUID> storeIds) {
        storeRepository.findByManagerId(userId).forEach(s -> s.getManagerIds().remove(userId));
        if (storeIds != null) {
            for (UUID storeId : Set.copyOf(storeIds)) {
                getEntity(storeId).getManagerIds().add(userId);
            }
        }
    }

    private static void apply(Store store, StoreRequest request) {
        store.setName(request.name().trim());
        store.setAddress(request.address());
        store.setCity(request.city().trim());
        store.setCountry(request.country());
        store.setTimezone(request.timezone());
    }
}
