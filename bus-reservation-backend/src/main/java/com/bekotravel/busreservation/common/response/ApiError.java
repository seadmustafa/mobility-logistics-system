package com.bekotravel.busreservation.common.response;

import java.util.List;

/**
 * @param code    stable, machine readable error code the frontend maps to a localized message
 * @param message default human readable message (localized via Accept-Language when available)
 * @param details field level problems, empty when not applicable
 */
public record ApiError(String code, String message, List<ErrorDetail> details) {

    public record ErrorDetail(String field, String code, String message) {
    }
}
