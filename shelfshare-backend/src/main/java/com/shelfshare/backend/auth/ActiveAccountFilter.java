package com.shelfshare.backend.auth;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Optional;

import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.user.AccountState;
import com.shelfshare.backend.user.AccountStatus;
import com.shelfshare.backend.user.UserService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/*
 * Checks the account of the logged-in user on EVERY request (one primary-key read).
 * - Account gone (purged) or expired, or credentials changed after this session logged in: the session ends with 401.
 * - Account not ACTIVE: 403, except the allowlist in isAllowedWhilePending (own profile, cancel
 *   deletion, logout, public config).
 * Anonymous requests pass untouched.
 */
final class ActiveAccountFilter extends OncePerRequestFilter {

    private static final String PENDING_BODY = "{\"type\":\"about:blank\",\"title\":\"Forbidden\",\"status\":403,"
            + "\"detail\":\"This account is pending deletion\",\"code\":\"" + ErrorCodes.ACCOUNT_PENDING_DELETION
            + "\"}";

    private final UserService userService;

    ActiveAccountFilter(UserService userService) {
        this.userService = userService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AccountPrincipal principal) {
            Optional<AccountState> state = userService.findAccountState(principal.getId());
            if (state.isEmpty() || state.get().credentialsVersion() != principal.getCredentialsVersion()) {
                SecurityContextHolder.clearContext();
                HttpSession session = request.getSession(false);
                if (session != null) {
                    session.invalidate();
                }
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }
            if (state.get().status() != AccountStatus.ACTIVE && !isAllowedWhilePending(request)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                response.getWriter().write(PENDING_BODY);
                return;
            }
        }
        chain.doFilter(request, response);
    }

    /* Exact matches only: any unusual form of the URL is denied (safe default). */
    private static boolean isAllowedWhilePending(HttpServletRequest request) {
        String method = request.getMethod();
        String path = request.getRequestURI();
        return ("GET".equals(method) && "/api/users/me".equals(path))
                || ("DELETE".equals(method) && "/api/users/me/deletion-request".equals(path))
                || ("POST".equals(method) && "/api/auth/logout".equals(path))
                || ("GET".equals(method) && "/api/config".equals(path));
    }
}