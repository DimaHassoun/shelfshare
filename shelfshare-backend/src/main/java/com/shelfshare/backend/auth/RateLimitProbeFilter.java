package com.shelfshare.backend.auth;

import java.io.IOException;
import java.lang.management.ManagementFactory;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/* TEMPORARY diagnostics. Enable with APP_PROBE_ENABLED=true and delete this class afterwards. */
@Component
@Order(-99)
@ConditionalOnProperty(name = "app.probe.enabled", havingValue = "true")
class RateLimitProbeFilter extends OncePerRequestFilter {

    private static final String BOOT_ID = UUID.randomUUID().toString().substring(0, 8);

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"/api/demo/accounts".equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        try {
            chain.doFilter(request, response);
        } finally {
            logger.info("PROBE boot=" + BOOT_ID
                    + " instance=" + System.getenv("RENDER_INSTANCE_ID")
                    + " uptimeS=" + ManagementFactory.getRuntimeMXBean().getUptime() / 1000
                    + " status=" + response.getStatus()
                    + " retryAfter=" + response.getHeader("Retry-After")
                    + " key=" + mask(request.getRemoteAddr())
                    + " cf=" + mask(request.getHeader("CF-Connecting-IP"))
                    + " xffLeft=" + mask(request.getHeader("X-Forwarded-For"))
                    + " ray=" + request.getHeader("CF-Ray")
                    + " heapMB=" + ManagementFactory.getMemoryMXBean().getHeapMemoryUsage().getUsed() / 1048576
                    + " " + rss());
        }
    }

    /* First characters (enough to tell 10.x from public) plus a hash to compare full values. */
    private static String mask(String value) {
        if (value == null) {
            return "null";
        }
        return value.substring(0, Math.min(6, value.length())) + "#" + Integer.toHexString(value.hashCode());
    }

    private static String rss() {
        try (var lines = Files.lines(Path.of("/proc/self/status"))) {
            return lines.filter(l -> l.startsWith("VmRSS")).findFirst().orElse("VmRSS:?").replaceAll("\\s+", "");
        } catch (IOException e) {
            return "VmRSS:?";
        }
    }
}
