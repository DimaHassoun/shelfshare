package com.shelfshare.backend.auth;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/* The password is raw (never trimmed). The size cap stops someone from making us hash a huge string. */
public record DeleteAccountRequest(
        @NotNull(message = "Password is required") @Size(max = 128, message = "Password must be at most 128 characters") String password) {

    /* A record prints every component by default: never print the password. */
    @Override
    public String toString() {
        return "DeleteAccountRequest[]";
    }
}