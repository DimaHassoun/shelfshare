package com.shelfshare.backend.discover;

import org.springframework.data.domain.Sort;
import org.springframework.data.domain.Sort.Direction;
import org.springframework.data.jpa.domain.JpaSort;

/*
 * The only sort keys a client may send. Each key maps to fixed JPQL paths
 * (never client text). Every list ends with u.id (total order).
 * "u" is the User alias and "b" the Book alias in DiscoverRepository.pageCards.
 */
public enum UserSort {
    USERNAME(Direction.ASC, "u.username", "u.id"),
    NAME(Direction.ASC, "u.lastName", "u.firstName", "u.username", "u.id"),
    FREE_BOOKS(Direction.DESC, "COUNT(b)", "u.id");

    private final Direction defaultDirection;
    private final String[] properties;

    UserSort(Direction defaultDirection, String... properties) {
        this.defaultDirection = defaultDirection;
        this.properties = properties;
    }

    /* requested may be null: the key's default direction is used. */
    public Sort toSort(Direction requested) {
        return JpaSort.unsafe(requested == null ? defaultDirection : requested, properties);
    }
}