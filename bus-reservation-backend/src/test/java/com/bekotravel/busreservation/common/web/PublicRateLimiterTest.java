package com.bekotravel.busreservation.common.web;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.support.TestProperties;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PublicRateLimiterTest {

    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-01T10:00:00Z"));
    // TestProperties: 10 reservations and 60 lookups per IP per hour
    private final PublicRateLimiter limiter = new PublicRateLimiter(TestProperties.defaults(), clock);

    @Test
    void blocksAfterTheLimitWithinTheWindow() {
        for (int i = 0; i < 10; i++) {
            limiter.acquire(PublicRateLimiter.Bucket.RESERVATION, "1.2.3.4");
        }
        assertThatThrownBy(() -> limiter.acquire(PublicRateLimiter.Bucket.RESERVATION, "1.2.3.4"))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(ErrorCode.TOO_MANY_REQUESTS);
    }

    @Test
    void limitsArePerClientAndPerBucket() {
        for (int i = 0; i < 10; i++) {
            limiter.acquire(PublicRateLimiter.Bucket.RESERVATION, "1.2.3.4");
        }
        limiter.acquire(PublicRateLimiter.Bucket.RESERVATION, "5.6.7.8");
        limiter.acquire(PublicRateLimiter.Bucket.LOOKUP, "1.2.3.4");
    }

    @Test
    void windowSlides() {
        for (int i = 0; i < 10; i++) {
            limiter.acquire(PublicRateLimiter.Bucket.RESERVATION, "1.2.3.4");
        }
        clock.advance(Duration.ofMinutes(61));
        limiter.acquire(PublicRateLimiter.Bucket.RESERVATION, "1.2.3.4");
        assertThat(clock.instant()).isAfter(Instant.parse("2026-12-01T11:00:00Z"));
    }

    private static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
