package com.shelfshare.backend.auth;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;

import com.shelfshare.backend.user.MyUserResponse;
import com.shelfshare.backend.user.UserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/*
 * Not @Transactional on purpose: the password check is slow (Argon2) and must not hold a connection.
 * Unknown email and wrong password both end as AuthenticationException, handled as one identical 401.
 * The rate limit runs first; the check itself runs behind the hashing gate.
 */
@Service
public class LoginService {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final UserService userService;
    private final AuthRateLimiter rateLimiter;
    private final HashingGate hashingGate;

    /* Wires authentication, session persistence, profile lookup, and auth protections. */
    public LoginService(AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository, UserService userService,
            AuthRateLimiter rateLimiter, HashingGate hashingGate) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.userService = userService;
        this.rateLimiter = rateLimiter;
        this.hashingGate = hashingGate;
    }

    /*
     * Applies rate limiting, performs the password check behind the hashing gate,
     * and saves an authenticated context for subsequent requests.
     */
    public MyUserResponse login(LoginRequest request, HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        rateLimiter.checkLogin(httpRequest.getRemoteAddr(), request.email());

        Authentication authentication = hashingGate.run(() -> authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.email(), request.password())));

        if (!(authentication.getPrincipal() instanceof AccountPrincipal principal)) {
            throw new IllegalStateException("Unexpected principal type");
        }

        // Session fixation defense: a session id that existed before login must not survive it.
        if (httpRequest.getSession(false) != null) {
            httpRequest.changeSessionId();
        }

        // Spring Security 6+ does not save the context for us: without this the next request is anonymous.
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        return MyUserResponse.from(userService.getById(principal.getId()));
    }

    /* Invalidate the existing HTTP session and clear the current authentication context. */
    public void logout(HttpServletRequest httpRequest) {
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }
}