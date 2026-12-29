package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import jakarta.servlet.http.HttpServletRequest;

class ClientIpRateLimitTest {

    private static String resolve(String configured, String peer, String headerValue) throws Exception {
        var request = new MockHttpServletRequest("POST", "/api/demo/accounts");
        request.setRemoteAddr(peer);
        if (headerValue != null) {
            request.addHeader("CF-Connecting-IP", headerValue);
        }
        var chain = new MockFilterChain();
        new ClientIpFilter(configured).doFilter(request, new MockHttpServletResponse(), chain);
        return ((HttpServletRequest) chain.getRequest()).getRemoteAddr();
    }

    @Test
    void changingProxyAddressesShareOneBucket() throws Exception {
        var now = new AtomicLong();
        var limiter = new TokenBucketLimiter(3, Duration.ofHours(1), now::get);
        for (int i = 1; i <= 3; i++) {
            assertThat(limiter.tryAcquire(resolve("CF-Connecting-IP", "10.0.0." + i, "203.0.113.7"))).isZero();
        }
        assertThat(limiter.tryAcquire(resolve("CF-Connecting-IP", "10.0.0.4", "203.0.113.7"))).isEqualTo(1200);
    }

    @Test
    void oneTokenReturnsExactlyAfterTwentyMinutes() {
        var now = new AtomicLong();
        var limiter = new TokenBucketLimiter(3, Duration.ofHours(1), now::get);
        for (int i = 0; i < 3; i++) {
            limiter.tryAcquire("a");
        }
        now.set(Duration.ofSeconds(1199).toNanos());
        assertThat(limiter.tryAcquire("a")).isPositive();
        now.set(Duration.ofSeconds(1200).toNanos());
        assertThat(limiter.tryAcquire("a")).isZero();
        assertThat(limiter.tryAcquire("a")).isPositive();
    }

    @Test
    void headerIsIgnoredWhenNotConfiguredOrInvalid() throws Exception {
        assertThat(resolve("", "10.0.0.1", "203.0.113.7")).isEqualTo("10.0.0.1");
        assertThat(resolve("CF-Connecting-IP", "10.0.0.1", null)).isEqualTo("10.0.0.1");
        assertThat(resolve("CF-Connecting-IP", "10.0.0.1", "evil.example.com")).isEqualTo("10.0.0.1");
        assertThat(resolve("CF-Connecting-IP", "10.0.0.1", "1.2.3.4, 5.6.7.8")).isEqualTo("10.0.0.1");
    }
}
