package com.bekotravel.busreservation.store.service;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.store.repository.StoreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Single source of truth for store-level authorization. ADMIN sees every store; STORE_MANAGER only the
 * stores in store_users; everyone else no store at all.
 */
@Service
@Transactional(readOnly = true)
public class StoreAccessService {

    private final StoreRepository storeRepository;

    public StoreAccessService(StoreRepository storeRepository) {
        this.storeRepository = storeRepository;
    }

    /**
     * @return empty when the user is unrestricted (ADMIN), otherwise the set of accessible store ids
     *         (possibly empty).
     */
    public Optional<Set<UUID>> storeScope(AuthenticatedUser user) {
        if (user.isAdmin()) {
            return Optional.empty();
        }
        if (user.isStoreManager()) {
            return Optional.of(storeRepository.findStoreIdsByManagerId(user.id()));
        }
        return Optional.of(Set.of());
    }

    public boolean canAccessStore(AuthenticatedUser user, UUID storeId) {
        return storeScope(user).map(ids -> ids.contains(storeId)).orElse(true);
    }

    public void assertCanAccessStore(AuthenticatedUser user, UUID storeId) {
        if (!canAccessStore(user, storeId)) {
            throw new BusinessException(ErrorCode.STORE_ACCESS_DENIED);
        }
    }

    public Set<UUID> assignedStoreIds(UUID userId) {
        return storeRepository.findStoreIdsByManagerId(userId);
    }
}
