package com.shelfshare.backend.common;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

/* One place for the paging limits, so every list endpoint follows the same contract. */
public final class PageRules {

    public static final int MAX_SIZE = 50;
    public static final int MAX_OFFSET = 10_000;
    public static final String DEFAULT_SIZE = "12"; // a String, because annotations need a constant

    static final String MSG_BAD_PAGE = "Invalid page or size";

    private PageRules() {
    }

    public static PageRequest of(int page, int size) {
        return of(page, size, Sort.unsorted());
    }

    public static PageRequest of(int page, int size, Sort sort) {
        if (page < 0 || size < 1 || size > MAX_SIZE || (long) page * size > MAX_OFFSET) {
            throw new InvalidRequestException(MSG_BAD_PAGE);
        }
        return PageRequest.of(page, size, sort);
    }
}