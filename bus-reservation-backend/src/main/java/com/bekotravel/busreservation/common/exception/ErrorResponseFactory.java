package com.bekotravel.busreservation.common.exception;

import com.bekotravel.busreservation.common.response.ApiError;
import com.bekotravel.busreservation.common.response.ApiResponse;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Component;

import java.util.List;

/** Builds localized error envelopes. Shared by the MVC advice and the security filter chain handlers. */
@Component
public class ErrorResponseFactory {

    private final MessageSource messageSource;

    public ErrorResponseFactory(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    public ApiResponse<Void> build(ErrorCode code, List<ApiError.ErrorDetail> details, Object... args) {
        String message = messageSource.getMessage(code.messageKey(), args, code.name(),
                LocaleContextHolder.getLocale());
        return ApiResponse.failure(new ApiError(code.name(), message, details == null ? List.of() : details));
    }

    public ApiResponse<Void> build(ErrorCode code) {
        return build(code, List.of());
    }

    public String message(String key, String fallback) {
        return messageSource.getMessage(key, null, fallback, LocaleContextHolder.getLocale());
    }
}
