package com.bekotravel.busreservation.common.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Optional;

/** Access to client IP / user agent of the current HTTP request (if any). */
public final class RequestMetadata {

    private static final int MAX_USER_AGENT = 512;

    private RequestMetadata() {
    }

    public static Optional<HttpServletRequest> currentRequest() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
            return Optional.of(attrs.getRequest());
        }
        return Optional.empty();
    }

    /** Remote address; X-Forwarded-For is already applied by server.forward-headers-strategy. */
    public static String clientIp() {
        return currentRequest().map(HttpServletRequest::getRemoteAddr).orElse(null);
    }

    public static String userAgent() {
        return currentRequest().map(r -> r.getHeader("User-Agent"))
                .map(ua -> ua.length() > MAX_USER_AGENT ? ua.substring(0, MAX_USER_AGENT) : ua)
                .orElse(null);
    }
}
