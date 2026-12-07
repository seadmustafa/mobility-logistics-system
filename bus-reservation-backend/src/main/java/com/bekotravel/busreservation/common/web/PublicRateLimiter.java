package com.bekotravel.busreservation.common.web;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Sliding-window limits for the anonymous website endpoints, keyed by client IP.
 * <p>
 * In-memory on purpose: the backend runs as a single instance. With several instances behind a load
 * balancer, move this to the proxy (e.g. nginx {@code limit_req}) or a shared store.
 */
@Component
public class PublicRateLimiter {

    public enum Bucket { RESERVATION, LOOKUP, VISIT }

    /** Page views per IP per hour: generous for real browsing, stops scripted floods. */
    private static final int VISITS_PER_HOUR = 600;

    private static final Duration WINDOW = Duration.ofHours(1);
    private static final int CLEANUP_EVERY = 1_000;

    private final Map<String, Deque<Instant>> hits = new ConcurrentHashMap<>();
    private final AppProperties.PublicApi limits;
    private final Clock clock;
    private int callsSinceCleanup;

    public PublicRateLimiter(AppProperties properties, Clock clock) {
        this.limits = properties.publicApi();
        this.clock = clock;
    }

    /** Records one call and throws 429 TOO_MANY_REQUESTS when the client is over its limit. */
    public void acquire(Bucket bucket, String clientKey) {
        int limit = switch (bucket) {
            case RESERVATION -> limits.reservationsPerIpPerHour();
            case LOOKUP -> limits.lookupsPerIpPerHour();
            case VISIT -> VISITS_PER_HOUR;
        };
        Instant now = Instant.now(clock);
        Instant windowStart = now.minus(WINDOW);
        String key = bucket + "|" + (clientKey == null ? "unknown" : clientKey);
        Deque<Instant> deque = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        boolean allowed;
        synchronized (deque) {
            while (!deque.isEmpty() && !deque.peekFirst().isAfter(windowStart)) {
                deque.pollFirst();
            }
            allowed = deque.size() < limit;
            if (allowed) {
                deque.addLast(now);
            }
        }
        maybeCleanup(windowStart);
        if (!allowed) {
            throw new BusinessException(ErrorCode.TOO_MANY_REQUESTS);
        }
    }

    private void maybeCleanup(Instant windowStart) {
        synchronized (this) {
            if (++callsSinceCleanup < CLEANUP_EVERY) {
                return;
            }
            callsSinceCleanup = 0;
        }
        hits.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                Instant last = e.getValue().peekLast();
                return last == null || !last.isAfter(windowStart);
            }
        });
    }
}
