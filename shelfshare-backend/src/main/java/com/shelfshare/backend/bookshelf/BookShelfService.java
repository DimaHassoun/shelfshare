package com.shelfshare.backend.bookshelf;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookRequest;
import com.shelfshare.backend.book.BookResponse;
import com.shelfshare.backend.book.BookService;
import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.shelf.ShelfService;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Service
public class BookShelfService {

    static final String MSG_SAME_SHELF = "Source and target shelves must be different";
    static final String MSG_LINK_MISSING = "Book is not on this shelf";
    static final String MSG_ALREADY_ON_TARGET = "Book is already on target shelf";
    static final String MSG_LAST_SHELF = "A book must belong to at least one shelf";
    static final String MSG_SHELF_NOT_EMPTY = "A shelf must be empty before delete.";

    private final BookShelfRepository bookShelfRepository;
    private final ShelfService shelfService;
    private final UserService userService;
    private final BookService bookService;
    private final CurrentUser currentUser;

    public BookShelfService(BookShelfRepository bookShelfRepository, ShelfService shelfService,
            UserService userService, BookService bookService, CurrentUser currentUser) {
        this.bookShelfRepository = bookShelfRepository;
        this.shelfService = shelfService;
        this.userService = userService;
        this.bookService = bookService;
        this.currentUser = currentUser;
    }

    /*
     * Lock order: shelf, then a brand-new book row (nobody else can lock it yet).
     */
    @Transactional
    public BookResponse createBookOnShelf(String shelfId, BookRequest bookRequest) {
        Shelf shelf = shelfService.getOwnedByIdForUpdate(shelfId);
        User owner = userService.getById(currentUser.id());
        Book book = bookService.create(owner, bookRequest);
        bookShelfRepository.save(new BookShelf(book, shelf));
        return BookResponse.from(book);
    }

    /* Lock order: book, then both shelves in ascending id order. */
    @Transactional
    public void moveBook(String fromShelfId, String toShelfId, String bookId) {
        // Backstop for non-HTTP callers. The controller already returns 400 for this.
        if (fromShelfId.equals(toShelfId)) {
            throw new ConflictException(MSG_SAME_SHELF);
        }
        Book book = bookService.getOwnedByIdForUpdate(bookId);

        Map<String, Shelf> lockedShelves = new HashMap<>();
        for (String id : Stream.of(fromShelfId, toShelfId).sorted().toList()) {
            lockedShelves.put(id, shelfService.getOwnedByIdForUpdate(id));
        }
        Shelf fromShelf = lockedShelves.get(fromShelfId);
        Shelf toShelf = lockedShelves.get(toShelfId);

        BookShelf sourceLink = bookShelfRepository.findById(new BookShelfId(bookId, fromShelf.getId()))
                .orElseThrow(() -> new ResourceNotFoundException(MSG_LINK_MISSING));

        if (bookShelfRepository.existsById(new BookShelfId(bookId, toShelf.getId()))) {
            throw new ConflictException(MSG_ALREADY_ON_TARGET);
        }

        bookShelfRepository.saveAndFlush(new BookShelf(book, toShelf));
        bookShelfRepository.delete(sourceLink);
    }

    /* Lock order: book, then shelf. */
    @Transactional
    public void placeBookOnShelf(String shelfId, String bookId) {
        Book book = bookService.getOwnedByIdForUpdate(bookId);
        Shelf shelf = shelfService.getOwnedByIdForUpdate(shelfId);
        bookShelfRepository.save(new BookShelf(book, shelf));
    }

    /* Lock order: book only. The shelf is read, not locked. */
    @Transactional
    public void removeBookFromShelf(String shelfId, String bookId) {
        Book book = bookService.getOwnedByIdForUpdate(bookId);
        Shelf shelf = shelfService.getOwnedById(shelfId);
        BookShelfId linkId = new BookShelfId(book.getId(), shelf.getId());
        BookShelf link = bookShelfRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException(MSG_LINK_MISSING));

        long count = bookShelfRepository.countByBook(book);
        if (count <= 1) {
            throw new ConflictException(MSG_LAST_SHELF);
        }
        bookShelfRepository.delete(link);
    }

    /* Lock order: shelf only. */
    @Transactional
    public void deleteShelf(String shelfId) {
        Shelf toDelete = shelfService.getOwnedByIdForUpdate(shelfId);
        if (bookShelfRepository.countByShelf(toDelete) > 0) {
            throw new ConflictException(MSG_SHELF_NOT_EMPTY);
        }
        shelfService.delete(toDelete);
    }

    @Transactional(readOnly = true)
    public List<BookResponse> getBooksFromShelf(String shelfId) {
        // 1. Verify shelf exists -> Throws 404 if missing
        Shelf shelf = shelfService.getById(shelfId);
        // 2. Return DTOs directly from the repository
        return bookShelfRepository.findBooksWithGenresByShelfId(shelf.getId()).stream().map(BookResponse::from)
                .toList();
    }

}