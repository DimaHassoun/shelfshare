package com.shelfshare.backend.shelf;

public record ShelfResponse(
    String id,
    String name,
    String ownerId,
    String ownerUsername
) { }