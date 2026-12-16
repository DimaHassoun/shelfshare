package com.shelfshare.backend.book;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/books")
public class BookController {
    private final BookService bookService;

    public BookController(BookService bookService) {
        this.bookService = bookService;
    }

    @GetMapping("/mine")
    public PageResponse<BookResponse> getOwnBooks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = PageRules.DEFAULT_SIZE) int size,
            @RequestParam(defaultValue = "TITLE") BookSort sort,
            @RequestParam(required = false) Sort.Direction direction,
            @RequestParam(required = false) BookStatus status,
            @RequestParam(required = false) Genre genre,
            @RequestParam(required = false) String q) {
        return bookService.getOwnBooks(page, size, sort, direction, status, genre, q);
    }

    @GetMapping("/{id}")
    public BookResponse getBook(@PathVariable UUID id) {
        return bookService.getById(id.toString());
    }

    @PutMapping("/{id}")
    public BookResponse updateBook(@PathVariable UUID id, @Valid @RequestBody BookRequest bookRequest) {
        return bookService.update(id.toString(), bookRequest);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBook(@PathVariable UUID id) {
        bookService.delete(id.toString());
    }
}
