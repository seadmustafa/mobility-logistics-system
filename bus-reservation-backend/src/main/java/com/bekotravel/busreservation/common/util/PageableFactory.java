package com.bekotravel.busreservation.common.util;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.response.ApiError;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Builds {@link Pageable}s from raw query parameters, clamping page size and only allowing sorting on
 * explicitly whitelisted fields. Client input is never used as a property path directly.
 */
@Component
public class PageableFactory {

    private final AppProperties.Pagination config;

    public PageableFactory(AppProperties properties) {
        this.config = properties.pagination();
    }

    /**
     * @param sort          "field,asc|desc" as sent by the client (nullable)
     * @param allowedFields map of public sort field name to entity property path
     * @param defaultSort   applied when the client does not provide a sort
     */
    public Pageable create(Integer page, Integer size, String sort, Map<String, String> allowedFields,
                           Sort defaultSort) {
        int safePage = page == null ? 0 : page;
        int safeSize = size == null ? config.defaultSize() : size;
        if (safePage < 0) {
            throw invalid("page");
        }
        if (safeSize < 1 || safeSize > config.maxSize()) {
            throw invalid("size");
        }
        return PageRequest.of(safePage, safeSize, parseSort(sort, allowedFields, defaultSort));
    }

    private Sort parseSort(String sort, Map<String, String> allowedFields, Sort defaultSort) {
        if (sort == null || sort.isBlank()) {
            return defaultSort;
        }
        String[] parts = sort.split(",");
        String property = allowedFields.get(parts[0].trim());
        if (property == null || parts.length > 2) {
            throw new BusinessException(ErrorCode.INVALID_SORT_FIELD,
                    List.of(new ApiError.ErrorDetail("sort", ErrorCode.INVALID_SORT_FIELD.name(),
                            "Allowed: " + String.join(", ", allowedFields.keySet()))));
        }
        Sort.Direction direction = Sort.Direction.ASC;
        if (parts.length == 2) {
            direction = Sort.Direction.fromOptionalString(parts[1].trim())
                    .orElseThrow(() -> invalid("sort"));
        }
        return Sort.by(direction, property);
    }

    private static BusinessException invalid(String field) {
        return new BusinessException(ErrorCode.INVALID_PARAMETER,
                List.of(new ApiError.ErrorDetail(field, ErrorCode.INVALID_PARAMETER.name(), null)));
    }
}
