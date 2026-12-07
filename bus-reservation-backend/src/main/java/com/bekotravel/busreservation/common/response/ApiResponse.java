package com.bekotravel.busreservation.common.response;

import java.time.Instant;

/**
 * Uniform response envelope for every endpoint.
 */
public record ApiResponse<T>(boolean success, T data, String message, ApiError error, Instant timestamp) {

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, null, null, Instant.now());
    }

    public static <T> ApiResponse<T> ok(T data, String message) {
        return new ApiResponse<>(true, data, message, null, Instant.now());
    }

    public static ApiResponse<Void> failure(ApiError error) {
        return new ApiResponse<>(false, null, null, error, Instant.now());
    }
}
