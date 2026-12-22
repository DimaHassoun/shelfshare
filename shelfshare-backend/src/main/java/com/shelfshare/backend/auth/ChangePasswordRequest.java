package com.shelfshare.backend.auth;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/* Both passwords are raw (never trimmed). The size cap stops someone from making us hash a huge string. */
public record ChangePasswordRequest(
        @NotNull(message = "Current password is required") @Size(max = 128, message = "Password must be at most 128 characters") String currentPassword,
        @NotNull(message = "New password is required") String newPassword) {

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

    @JsonIgnore
    @AssertTrue(message = "The new password must be different from the current one")
    public boolean isNewPasswordDifferent() {
        return newPassword == null || currentPassword == null || !newPassword.equals(currentPassword);
    }

    /* A record prints every component by default: never print a password. */
    @Override
    public String toString() {
        return "ChangePasswordRequest[]";
    }
}