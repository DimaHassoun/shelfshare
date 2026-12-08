package com.shelfshare.backend.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/*
 * The email is normalized exactly like signup. The password is raw (never trimmed).
 * The password size cap stops someone from making us hash a huge string.
 */
public record LoginRequest(
        @NotBlank(message = "Email is required") @Size(max = 254, message = "Email must be at most 254 characters") String email,

        @NotNull(message = "Password is required") @Size(max = 128, message = "Password must be at most 128 characters") String password) {

    public LoginRequest {
        email = SignupRequest.normalizeIdentifier(email);
    }

    /* A record prints every component by default: never print the email or the password. */
    @Override
    public String toString() {
        return "LoginRequest[]";
    }
}