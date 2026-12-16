package com.shelfshare.backend.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank(message = "First name is required") @Size(max = 50, message = "First name must be at most 50 characters") @Pattern(regexp = NAME_REGEX, message = "First name must not contain whitespace") String firstName,
        @NotBlank(message = "Last name is required") @Size(max = 50, message = "Last name must be at most 50 characters") @Pattern(regexp = NAME_REGEX, message = "Last name must not contain whitespace") String lastName,
        @Size(max = 500, message = "Bio must be at most 500 characters") String bio) {

    static final String NAME_REGEX = "^[^\\s]+$";

    public ProfileUpdateRequest {
        bio = (bio == null || bio.isBlank()) ? null : bio.strip();
    }
}