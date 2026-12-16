package com.shelfshare.backend.book;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record BookResponse(
        String id,
        String ownerId,
        String ownerUsername,
        String title,
        String author,
        String description,
        List<Genre> genres,
        BookCondition condition,
        BookStatus status,
        BigDecimal price,
        Instant createdAt) {

    /* Must be called while the book's genres are loaded (inside the service transaction or after a fetch join). */
    public static BookResponse from(Book book) {
        return new BookResponse(
                book.getId(),
                book.getOwnerId(),
                book.getOwnerUsername(),
                book.getTitle(),
                book.getAuthor(),
                book.getDescription(),
                // Sorted in enum declaration order: the database gives no order, and every list needs one.
                book.getGenres().stream().sorted().toList(),
                book.getCondition(),
                book.getStatus(),
                book.getPrice(),
                book.getCreatedAt());
    }
}