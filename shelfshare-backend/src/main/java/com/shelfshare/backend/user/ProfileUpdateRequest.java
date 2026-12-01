package com.shelfshare.backend.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank(message = "First name is required") @Size(max = 50, message = "First name must be at most 50 characters") String firstName,
        @NotBlank(message = "Last name is required") @Size(max = 50, message = "Last name must be at most 50 characters") String lastName,
        @Size(max = 500, message = "Bio must be at most 500 characters") String bio) {

    public ProfileUpdateRequest {
        firstName = firstName == null ? null : firstName.strip();
        lastName = lastName == null ? null : lastName.strip();
        bio = (bio == null || bio.isBlank()) ? null : bio.strip();
    }
}