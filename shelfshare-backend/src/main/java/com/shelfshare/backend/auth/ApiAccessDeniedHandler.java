package com.shelfshare.backend.auth;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;

import com.shelfshare.backend.common.ErrorCodes;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/*
 * Spring Security answers a failed CSRF check with an empty 403. This gives it the same JSON shape
 * and a constant code as every other error, so the client can show its own message.
 * Nothing from the request is echoed.
 */
final class ApiAccessDeniedHandler implements AccessDeniedHandler {

    private static final String BODY = "{\"type\":\"about:blank\",\"title\":\"Forbidden\",\"status\":403,"
            + "\"detail\":\"The request was rejected\",\"code\":\"" + ErrorCodes.ACCESS_DENIED + "\"}";

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException exception)
            throws IOException {
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(BODY);
    }
}