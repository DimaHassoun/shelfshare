package com.shelfshare.backend.bookshelf;

import java.net.URI;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.book.BookRequest;
import com.shelfshare.backend.book.BookResponse;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.book.BookSort;
import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/shelves")
public class BookShelfController {
    private final BookShelfService bookShelfService;

    public BookShelfController(BookShelfService bookShelfService) {
        this.bookShelfService = bookShelfService;
    }

    /*
     * Create a new book directly on a shelf. Rule: a book must be on at least one
     * shelf.
     */
    @PostMapping("/{shelfId}/books")
    public ResponseEntity<BookResponse> createBook(@PathVariable UUID shelfId,
            @Valid @RequestBody BookRequest request) {
        BookResponse created = bookShelfService.createBookOnShelf(shelfId.toString(), request);
        return ResponseEntity
                .created(URI.create("/api/books/" + created.id()))
                .body(created);
    }

    /* Move a book atomically from one shelf to another. */
    @PostMapping("/books/{bookId}/move")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void moveBook(@PathVariable UUID bookId, @Valid @RequestBody MoveBookRequest request) {
        bookShelfService.moveBook(
                request.fromShelfId().toString(),
                request.toShelfId().toString(),
                bookId.toString());
    }

    /* Add an existing book to a shelf */
    @PutMapping("/{shelfId}/books/{bookId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void placeBookOnShelf(@PathVariable UUID shelfId, @PathVariable UUID bookId) {
        bookShelfService.placeBookOnShelf(shelfId.toString(), bookId.toString());
    }

    @DeleteMapping("/{shelfId}/books/{bookId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeBookFromShelf(@PathVariable UUID shelfId, @PathVariable UUID bookId) {
        bookShelfService.removeBookFromShelf(shelfId.toString(), bookId.toString());
    }

    /*
     * Lives here (not in ShelfController) because it needs the book_shelf emptiness
     * check.
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteShelf(@PathVariable UUID id) {
        bookShelfService.deleteShelf(id.toString());
    }

    /*
     * Public read, paged and filtered. Limits are checked in PageRules; an unknown
     * sort, direction, status or genre gives 400; q must be 2 to 50 characters.
     */
    @GetMapping("/{shelfId}/books")
    public PageResponse<BookResponse> getBooksFromShelf(@PathVariable UUID shelfId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = PageRules.DEFAULT_SIZE) int size,
            @RequestParam(defaultValue = "TITLE") BookSort sort,
            @RequestParam(required = false) Sort.Direction direction,
            @RequestParam(required = false) BookStatus status,
            @RequestParam(required = false) Genre genre,
            @RequestParam(required = false) String q) {
        return bookShelfService.getBooksFromShelf(shelfId.toString(), page, size, sort, direction, status, genre, q);
    }

    /*
     * Caller's own shelves with book counts, paged. Moved here from ShelfController
     * (shelf/ must not import bookshelf/).
     */
    @GetMapping
    public PageResponse<ShelfSummaryResponse> getOwnShelves(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = PageRules.DEFAULT_SIZE) int size) {
        return bookShelfService.getOwnShelves(page, size);
    }
}