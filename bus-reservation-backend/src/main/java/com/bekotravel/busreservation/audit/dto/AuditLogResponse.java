package com.bekotravel.busreservation.audit.dto;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.entity.AuditLog;
import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

public record AuditLogResponse(UUID id, UUID userId, AuditAction action, String entityType, String entityId,
                               JsonNode oldValue, JsonNode newValue, String ipAddress, String userAgent,
                               Instant createdAt) {

    public static AuditLogResponse from(AuditLog a) {
        return new AuditLogResponse(a.getId(), a.getUserId(), a.getAction(), a.getEntityType(), a.getEntityId(),
                a.getOldValue(), a.getNewValue(), a.getIpAddress(), a.getUserAgent(), a.getCreatedAt());
    }
}
