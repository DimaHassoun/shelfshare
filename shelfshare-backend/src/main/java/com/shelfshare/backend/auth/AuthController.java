package com.shelfshare.backend.auth;

import java.net.URI;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.user.MyUserResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

/*
 * Public authentication endpoints for signup, login, and session logout.
 * It passes only the remote address needed for signup and login rate limiting.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final SignupService signupService;
    private final LoginService loginService;

    /* Wires the HTTP endpoints to signup and session-login services. */
    public AuthController(SignupService signupService, LoginService loginService) {
        this.signupService = signupService;
        this.loginService = loginService;
    }

    /* Anonymous endpoint. The username is [a-z0-9_] only, so the Location header is safe. */
    @PostMapping("/signup")
    public ResponseEntity<SignupResponse> signup(@Valid @RequestBody SignupRequest request,
            HttpServletRequest httpRequest) {
        SignupResponse created = signupService.signup(request, httpRequest.getRemoteAddr());
        return ResponseEntity.created(URI.create("/api/users/" + created.username())).body(created);
    }

    /* Anonymous endpoint. Returns the owner view; the session cookie is set by the container. */
    @PostMapping("/login")
    public MyUserResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        return loginService.login(request, httpRequest, httpResponse);
    }

    /* Invalidates the authenticated session and returns no response body. */
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest httpRequest) {
        loginService.logout(httpRequest);
    }
}