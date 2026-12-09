package com.shelfshare.backend.auth;

import java.text.Normalizer;
import java.util.Locale;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/*
 * Order: normalize (compact constructor), then validate, then uniqueness, then store.
 * The password rules are separate boolean checks: a violation reports "false", never the password itself.
 */
public record SignupRequest(
        @NotBlank(message = "Username is required") @Pattern(regexp = USERNAME_REGEX, message = "Username must be 3 to 30 characters: lowercase letters, numbers and underscores") String username,

        @NotBlank(message = "Email is required") @Size(max = 254, message = "Email must be at most 254 characters") @Pattern(regexp = EMAIL_REGEX, message = "Invalid email address") String email,

        @NotNull(message = "Password is required") String password,

        @NotBlank(message = "First name is required") @Size(max = 50, message = "First name must be at most 50 characters") @Pattern(regexp = NAME_REGEX, message = "First name must not contain whitespace") String firstName,

        @NotBlank(message = "Last name is required") @Size(max = 50, message = "Last name must be at most 50 characters") @Pattern(regexp = NAME_REGEX, message = "Last name must not contain whitespace") String lastName) {

    static final String USERNAME_REGEX = "^[a-z0-9_]{3,30}$";
    static final String EMAIL_REGEX = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$";
    static final String NAME_REGEX = "^[^\\s]+$";

    public SignupRequest {
        username = normalizeIdentifier(username);
        email = normalizeIdentifier(email);
        // Names must not contain whitespace, including leading or trailing spaces.
        // The password is never trimmed, normalized or altered: a trailing space is
        // part of it.
    }

    /*
     * NFKC first (fullwidth look-alikes become plain characters), then strip, then
     * lower-case with a fixed locale.
     */
    static String normalizeIdentifier(String raw) {
        if (raw == null) {
            return null;
        }
        return Normalizer.normalize(raw, Normalizer.Form.NFKC).strip().toLowerCase(Locale.ROOT);
    }

    @JsonIgnore
    @AssertTrue(message = "Password must be 12 to 128 characters long")
    public boolean isPasswordLengthValid() {
        return password == null || PasswordPolicy.hasValidLength(password);
    }

    @JsonIgnore
    @AssertTrue(message = "Password may contain only letters, numbers, spaces and standard symbols (no non-ASCII characters)")
    public boolean isPasswordCharsValid() {
        return password == null || PasswordPolicy.hasOnlyAllowedCharacters(password);
    }

    /*
     * Only reported when the length is fine, so a short password gets one clear
     * message.
     */
    @JsonIgnore
    @AssertTrue(message = "This password is too common or too easy to guess")
    public boolean isPasswordNotCommon() {
        return password == null || !PasswordPolicy.hasValidLength(password) || !PasswordPolicy.isCommon(password);
    }

    @JsonIgnore
    @AssertTrue(message = "Password must not be the same as your username or email")
    public boolean isPasswordDifferentFromAccountName() {
        return password == null || !(password.equalsIgnoreCase(username) || password.equalsIgnoreCase(email));
    }

    /*
     * A record prints every component by default: never print the password or the
     * email.
     */
    @Override
    public String toString() {
        return "SignupRequest[username=" + username + "]";
    }
}