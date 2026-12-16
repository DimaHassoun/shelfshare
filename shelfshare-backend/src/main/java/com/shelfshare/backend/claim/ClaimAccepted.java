package com.shelfshare.backend.claim;

public record ClaimAccepted(
        String requesterId,
        String ownerId,
        String title,
        String author) {
}
