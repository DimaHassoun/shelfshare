package com.shelfshare.backend.bookshelf;

public record ShelfSummaryResponse(String id, String name, String ownerId, long bookCount) {
}