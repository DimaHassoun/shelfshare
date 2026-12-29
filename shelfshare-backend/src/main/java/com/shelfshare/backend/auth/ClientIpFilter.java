package com.shelfshare.backend.auth;

import java.io.IOException;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;

/*
 * Makes getRemoteAddr() return the address from one trusted proxy header, so every rate limit
 * keeps using getRemoteAddr(). Off unless app.client-ip.header is set. Set it ONLY where every
 * request passes through a proxy that overwrites that header (Render: CF-Connecting-IP).
 */
@Component
@Order(-101) // before the Spring Security chain (-100)
class ClientIpFilter extends OncePerRequestFilter {

    private static final Pattern IPV4 = Pattern.compile(
            "((25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(25[0-5]|2[0-4]\\d|1?\\d?\\d)");
    private static final Pattern IPV6_CHARS = Pattern.compile("(?=.*:)[0-9a-fA-F:.]{2,45}");

    private final String header;

    ClientIpFilter(@Value("${app.client-ip.header:}") String header) {
        this.header = header.strip();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String ip = header.isEmpty() ? null : parse(request.getHeader(header));
        if (ip == null) {
            if (!header.isEmpty() && !"/actuator/health".equals(request.getRequestURI())) {
                logger.warn("Trusted client IP header is missing or invalid; using the connection address");
            }
            chain.doFilter(request, response);
            return;
        }
        chain.doFilter(new HttpServletRequestWrapper(request) {
            @Override
            public String getRemoteAddr() {
                return ip;
            }
        }, response);
    }

    /* Accepts one IP literal only and never does a DNS lookup. Returns null for anything else. */
    static String parse(String value) {
        if (value == null) {
            return null;
        }
        String ip = value.strip();
        if (!IPV4.matcher(ip).matches() && !IPV6_CHARS.matcher(ip).matches()) {
            return null;
        }
        try {
            return InetAddress.getByName(ip).getHostAddress();
        } catch (UnknownHostException e) {
            return null;
        }
    }
}
