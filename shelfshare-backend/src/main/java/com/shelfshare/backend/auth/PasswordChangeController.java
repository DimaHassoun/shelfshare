package com.shelfshare.backend.auth;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

/* Lives in auth/ (like AccountDeletionController): user/ must not depend on auth/. */
@RestController
@RequestMapping("/api/users/me/password")
public class PasswordChangeController {

    private final PasswordService passwordService;

    public PasswordChangeController(PasswordService passwordService) {
        this.passwordService = passwordService;
    }

    /* 204, or 403 WRONG_PASSWORD, or 429. The current session ends (credentials_version changed). */
    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        passwordService.change(request.currentPassword(), request.newPassword());
    }
}