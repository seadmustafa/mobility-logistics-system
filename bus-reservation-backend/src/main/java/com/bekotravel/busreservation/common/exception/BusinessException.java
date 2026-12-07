package com.bekotravel.busreservation.common.exception;

import com.bekotravel.busreservation.common.response.ApiError;
import lombok.Getter;

import java.util.List;

/**
 * Base class for all expected (domain) failures. Mapped to {@link ErrorCode#status()} by the global handler.
 */
@Getter
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;
    private final transient Object[] messageArgs;
    private final transient List<ApiError.ErrorDetail> details;

    public BusinessException(ErrorCode errorCode, Object... messageArgs) {
        this(errorCode, List.of(), messageArgs);
    }

    public BusinessException(ErrorCode errorCode, List<ApiError.ErrorDetail> details, Object... messageArgs) {
        super(errorCode.name());
        this.errorCode = errorCode;
        this.messageArgs = messageArgs;
        this.details = details == null ? List.of() : List.copyOf(details);
    }
}
