package com.shelfshare.backend.discover;

import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.book.BookResponse;
import com.shelfshare.backend.book.BookSort;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;

/*
 * GET /api/books (no path): books of other users in open libraries. The literals
 * /api/books/mine and /api/books/{id} live in BookController and do not collide.
 */
@RestController
@RequestMapping("/api/books")
public class DiscoverBooksController {

    private final DiscoverService discoverService;

    public DiscoverBooksController(DiscoverService discoverService) {
        this.discoverService = discoverService;
    }

    /* Unknown sort, direction, status or genre gives 400; q must be 2 to 50 characters. */
    @GetMapping
    public PageResponse<BookResponse> discoverBooks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = PageRules.DEFAULT_SIZE) int size,
            @RequestParam(defaultValue = "ADDED") BookSort sort,
            @RequestParam(required = false) Sort.Direction direction,
            @RequestParam(required = false) BookStatus status,
            @RequestParam(required = false) Genre genre,
            @RequestParam(required = false) Integer cityCode,
            @RequestParam(required = false) String q) {
        return discoverService.getBooks(page, size, sort, direction, status, genre, cityCode, q);
    }
}