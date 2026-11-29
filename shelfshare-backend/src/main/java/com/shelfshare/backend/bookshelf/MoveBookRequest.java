package com.shelfshare.backend.bookshelf;

import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;

public record MoveBookRequest(
                @NotNull(message = "fromShelfId is required") UUID fromShelfId,
                @NotNull(message = "toShelfId is required") UUID toShelfId) {
        @JsonIgnore
        @AssertTrue(message = "Source and target shelves must be different")
        public boolean isDifferentShelves() {
                if (fromShelfId == null || toShelfId == null) {
                        return true; // @NotNull reports that already
                }
                return !fromShelfId.equals(toShelfId);
        }
}
