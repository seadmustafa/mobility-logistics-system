package com.bekotravel.busreservation.audit.controller;

import com.bekotravel.busreservation.audit.dto.AuditLogResponse;
import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditQueryService;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.util.DateRange;
import com.bekotravel.busreservation.common.util.PageableFactory;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@Tag(name = "Admin - audit logs", description = "ADMIN only (AUDIT_VIEW)")
@RestController
@RequestMapping("/api/v1/admin/audit-logs")
@PreAuthorize("hasAuthority('AUDIT_VIEW')")
public class AuditLogController {

    private static final Map<String, String> SORT_FIELDS = Map.of("createdAt", "createdAt", "action", "action");

    private final AuditQueryService auditQueryService;
    private final PageableFactory pageableFactory;
    private final AppProperties properties;

    public AuditLogController(AuditQueryService auditQueryService, PageableFactory pageableFactory,
                              AppProperties properties) {
        this.auditQueryService = auditQueryService;
        this.pageableFactory = pageableFactory;
        this.properties = properties;
    }

    @GetMapping
    public ApiResponse<PageResponse<AuditLogResponse>> search(
            @RequestParam(required = false) UUID userId,
            @RequestParam(required = false) AuditAction action,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) String entityId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        DateRange range = DateRange.ofLocalDates(from, to, properties.booking().businessTimezone());
        return ApiResponse.ok(auditQueryService.search(userId, action, entityType, entityId, range,
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }

    @GetMapping("/{id}")
    public ApiResponse<AuditLogResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(auditQueryService.get(id));
    }
}
