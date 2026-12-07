package com.bekotravel.busreservation.audit.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.entity.AuditLog;
import com.bekotravel.busreservation.audit.repository.AuditLogRepository;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.web.RequestMetadata;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;

/**
 * Writes audit records inside the caller's transaction, so an action that is rolled back is not audited
 * as having happened. Callers must never pass passwords, hashes or tokens as old/new values.
 */
@Slf4j
@Service
public class AuditService {

    private final AuditLogRepository repository;
    private final CurrentUserProvider currentUserProvider;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public AuditService(AuditLogRepository repository, CurrentUserProvider currentUserProvider,
                        ObjectMapper objectMapper, Clock clock) {
        this.repository = repository;
        this.currentUserProvider = currentUserProvider;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    @Transactional
    public void record(AuditAction action, String entityType, Object entityId, Object oldValue, Object newValue) {
        UUID actorId = currentUserProvider.current().map(AuthenticatedUser::id).orElse(null);
        recordAs(actorId, action, entityType, entityId, oldValue, newValue);
    }

    @Transactional
    public void record(AuditAction action, String entityType, Object entityId, Object newValue) {
        record(action, entityType, entityId, null, newValue);
    }

    /** For flows without an authenticated principal yet (login). */
    @Transactional
    public void recordAs(UUID actorId, AuditAction action, String entityType, Object entityId,
                         Object oldValue, Object newValue) {
        AuditLog entry = new AuditLog();
        entry.setUserId(actorId);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId == null ? null : entityId.toString());
        entry.setOldValue(oldValue == null ? null : objectMapper.valueToTree(oldValue));
        entry.setNewValue(newValue == null ? null : objectMapper.valueToTree(newValue));
        entry.setIpAddress(RequestMetadata.clientIp());
        entry.setUserAgent(RequestMetadata.userAgent());
        entry.setCreatedAt(Instant.now(clock));
        repository.save(entry);
        log.info("audit action={} entityType={} entityId={} actor={}", action, entityType, entityId, actorId);
    }
}
