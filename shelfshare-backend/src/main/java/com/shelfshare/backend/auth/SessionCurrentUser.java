package com.shelfshare.backend.auth;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import com.shelfshare.backend.common.CurrentUser;

/* The only real CurrentUser: the id comes from the session, never from the request (SEC-01). Fails closed. */
@Component
class SessionCurrentUser implements CurrentUser {

    /*
     * Reads the authenticated AccountPrincipal from Spring Security's thread-local
     * context. Requests outside that context are rejected.
     */
    @Override
    public String id() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AccountPrincipal principal) {
            return principal.getId();
        }
        throw new IllegalStateException("No authenticated user");
    }
}