package com.shelfshare.backend.claim;

import java.time.Instant;

public record IncomingClaimResponse(
        String id,
        String bookId,
        String bookTitle,
        String bookAuthor,
        String requesterUsername,
        Instant createdAt) {
}
