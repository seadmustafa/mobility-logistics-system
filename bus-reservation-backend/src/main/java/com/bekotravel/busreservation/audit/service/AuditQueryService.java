package com.bekotravel.busreservation.audit.service;

import com.bekotravel.busreservation.audit.dto.AuditLogResponse;
import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.entity.AuditLog;
import com.bekotravel.busreservation.audit.repository.AuditLogRepository;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.util.DateRange;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class AuditQueryService {

    private final AuditLogRepository repository;

    public AuditQueryService(AuditLogRepository repository) {
        this.repository = repository;
    }

    public PageResponse<AuditLogResponse> search(UUID userId, AuditAction action, String entityType, String entityId,
                                                 DateRange range, Pageable pageable) {
        Specification<AuditLog> spec = (root, q, cb) -> cb.conjunction();
        if (userId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("userId"), userId));
        }
        if (action != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("action"), action));
        }
        if (entityType != null && !entityType.isBlank()) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("entityType"), entityType.trim()));
        }
        if (entityId != null && !entityId.isBlank()) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("entityId"), entityId.trim()));
        }
        if (range.from() != null) {
            spec = spec.and((root, q, cb) -> cb.greaterThanOrEqualTo(root.get("createdAt"), range.from()));
        }
        if (range.to() != null) {
            spec = spec.and((root, q, cb) -> cb.lessThan(root.get("createdAt"), range.to()));
        }
        return PageResponse.of(repository.findAll(spec, pageable), AuditLogResponse::from);
    }

    public AuditLogResponse get(UUID id) {
        return repository.findById(id).map(AuditLogResponse::from)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUDIT_LOG_NOT_FOUND));
    }
}
