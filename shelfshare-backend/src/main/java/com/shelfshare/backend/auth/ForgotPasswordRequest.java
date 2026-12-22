package com.shelfshare.backend.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/* The email is normalized exactly like signup and login. */
public record ForgotPasswordRequest(
        @NotBlank(message = "Email is required") @Size(max = 254, message = "Email must be at most 254 characters") String email) {

    public ForgotPasswordRequest {
        email = SignupRequest.normalizeIdentifier(email);
    }

    /* A record prints every component by default: never print the email. */
    @Override
    public String toString() {
        return "ForgotPasswordRequest[]";
    }
}