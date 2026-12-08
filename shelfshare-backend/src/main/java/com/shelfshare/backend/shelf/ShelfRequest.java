package com.shelfshare.backend.shelf;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ShelfRequest(
        @NotBlank(message = "Name is required") @Size(max = 50, message = "Name must be at most 50 characters") String name) {

    /* Strip first, so validation and the uniqueness check both see the stored form. */
    public ShelfRequest {
        name = name == null ? null : name.strip();
    }
}