package com.shelfshare.backend.book;

import org.springframework.data.domain.Sort;
import org.springframework.data.domain.Sort.Direction;
import org.springframework.data.jpa.domain.JpaSort;

/*
 * The only sort keys a client may send. Each key maps to fixed property paths
 * (never client text). Every list ends with b.id (total order).
 * "b" is the Book alias in BookRepository and BookShelfRepository queries.
 */
public enum BookSort {
    TITLE(Direction.ASC, "b.title", "b.id"),
    AUTHOR(Direction.ASC, "b.author", "b.title", "b.id"),
    ADDED(Direction.DESC, "b.createdAt", "b.id");

    private final Direction defaultDirection;
    private final String[] properties;

    BookSort(Direction defaultDirection, String... properties) {
        this.defaultDirection = defaultDirection;
        this.properties = properties;
    }

    public Sort toSort(Direction requested) {
        return JpaSort.unsafe(requested == null ? defaultDirection : requested, properties);
    }
}
