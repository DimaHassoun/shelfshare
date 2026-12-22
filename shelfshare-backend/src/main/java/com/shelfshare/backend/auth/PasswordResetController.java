package com.shelfshare.backend.auth;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/* Anonymous endpoints (permitAll in SecurityConfig). The client IP comes from getRemoteAddr() only. */
@RestController
@RequestMapping("/api/auth")
public class PasswordResetController {

    private final PasswordService passwordService;

    public PasswordResetController(PasswordService passwordService) {
        this.passwordService = passwordService;
    }

    /* Always 202 for a well-formed request: the answer never says whether the email has an account. */
    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void forgotPassword(@Valid @RequestBody ForgotPasswordRequest request, HttpServletRequest httpRequest) {
        passwordService.requestReset(request.email(), httpRequest.getRemoteAddr());
    }

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest request, HttpServletRequest httpRequest) {
        passwordService.reset(request.token(), request.newPassword(), httpRequest.getRemoteAddr());
    }
}