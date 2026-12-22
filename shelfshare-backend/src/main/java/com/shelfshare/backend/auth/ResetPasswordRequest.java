package com.shelfshare.backend.auth;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/* Same password rules as signup (the "not equal to username or email" rule needs a lookup, so it is skipped). */
public record ResetPasswordRequest(
        @NotBlank(message = "Token is required") @Size(max = 100, message = "Token is too long") String token,
        @NotNull(message = "Password is required") String newPassword) {

    @JsonIgnore
    @AssertTrue(message = "Password must be 12 to 128 characters long")
    public boolean isPasswordLengthValid() {
        return newPassword == null || PasswordPolicy.hasValidLength(newPassword);
    }

    @JsonIgnore
    @AssertTrue(message = "Password may contain only letters, numbers, spaces and standard symbols (no non-ASCII characters)")
    public boolean isPasswordCharsValid() {
        return newPassword == null || PasswordPolicy.hasOnlyAllowedCharacters(newPassword);
    }

    @JsonIgnore
    @AssertTrue(message = "This password is too common or too easy to guess")
    public boolean isPasswordNotCommon() {
        return newPassword == null || !PasswordPolicy.hasValidLength(newPassword)
                || !PasswordPolicy.isCommon(newPassword);
    }

    /* A record prints every component by default: never print the token or the password. */
    @Override
    public String toString() {
        return "ResetPasswordRequest[]";
    }
}