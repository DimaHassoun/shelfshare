package com.shelfshare.backend.bookshelf;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.JpaSort;

import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookRequest;
import com.shelfshare.backend.book.BookResponse;
import com.shelfshare.backend.book.BookService;
import com.shelfshare.backend.book.BookSort;
import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.common.SearchPattern;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.shelf.ShelfResponse;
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
        return createBookOnShelfFor(currentUser.id(), shelfId, bookRequest);
    }

    /*
     * ownerId is a server-side id, never request input. Same lock order as
     * above.
     */
    @Transactional
    public BookResponse createBookOnShelfFor(String ownerId, String shelfId, BookRequest bookRequest) {
        Shelf shelf = shelfService.getOwnedByIdForUpdateFor(ownerId, shelfId);
        User owner = userService.getById(ownerId);
        Book book = bookService.create(owner, bookRequest);
        bookShelfRepository.save(new BookShelf(book, shelf));
        return BookResponse.from(book);
    }

    /* Lock order: book, then both shelves in ascending id order. */
    @Transactional
    public void moveBook(String fromShelfId, String toShelfId, String bookId) {
        // Backstop for non-HTTP callers. The controller already returns 400 for this.
        if (fromShelfId.equals(toShelfId)) {
            throw new ConflictException(MSG_SAME_SHELF, ErrorCodes.SAME_SHELF);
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
            throw new ConflictException(MSG_ALREADY_ON_TARGET, ErrorCodes.BOOK_ALREADY_ON_SHELF);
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
            throw new ConflictException(MSG_LAST_SHELF, ErrorCodes.LAST_SHELF);
        }
        bookShelfRepository.delete(link);
    }

    /* Lock order: shelf only. */
    @Transactional
    public void deleteShelf(String shelfId) {
        Shelf toDelete = shelfService.getOwnedByIdForUpdate(shelfId);
        if (bookShelfRepository.countByShelf(toDelete) > 0) {
            throw new ConflictException(MSG_SHELF_NOT_EMPTY, ErrorCodes.SHELF_NOT_EMPTY);
        }
        shelfService.delete(toDelete);
    }

    /*
     * Public read, paged, filtered. Statements: shelf lookup, page of ids, count
     * (skipped by Spring Data when the first page is not full), books with genres =
     * at most 4, whatever the shelf size. Parameters are checked first, so bad
     * input
     * never reaches the database. All statements run in one REPEATABLE READ
     * snapshot.
     * A null direction, status, genre or search means "default" or "no filter".
     */
    @Transactional(readOnly = true)
    public PageResponse<BookResponse> getBooksFromShelf(String shelfId, int page, int size, BookSort sort,
            Sort.Direction direction, BookStatus status, Genre genre, String search) {
        Pageable pageable = PageRules.of(page, size, sort.toSort(direction));
        String pattern = SearchPattern.of(search);
        ShelfResponse shelf = shelfService.getVisibleById(shelfId);

        Page<String> ids = bookShelfRepository.pageBookIds(shelf.id(), status, genre, pattern, pageable);
        if (ids.isEmpty()) {
            return PageResponse.of(List.of(), ids);
        }

        Map<String, Book> byId = new HashMap<>();
        for (Book book : bookShelfRepository.findWithGenresByIdIn(ids.getContent())) {
            byId.put(book.getId(), book);
        }
        List<BookResponse> items = ids.getContent().stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(BookResponse::from)
                .toList();
        return PageResponse.of(items, ids);
    }

    private static final Sort OWN_SHELVES_SORT = JpaSort.unsafe(Sort.Direction.ASC, "s.name", "s.id");

    /*
     * Caller's own shelves with book counts: 1 statement, or 2 when the page is
     * full.
     */
    @Transactional(readOnly = true)
    public PageResponse<ShelfSummaryResponse> getOwnShelves(int page, int size) {
        Pageable pageable = PageRules.of(page, size, OWN_SHELVES_SORT);
        Page<ShelfSummaryResponse> result = bookShelfRepository.pageOwnSummaries(currentUser.id(), pageable);
        return PageResponse.of(result.getContent(), result);
    }

    /** Not Current user shelves */
    @Transactional(readOnly = true)
    public PageResponse<ShelfSummaryResponse> getShelvesOfUser(String username, int page, int size) {
        Pageable pageable = PageRules.of(page, size, OWN_SHELVES_SORT);
        User owner = userService.getByUsername(username); // 404 unless open library AND ACTIVE
        Page<ShelfSummaryResponse> result = bookShelfRepository.pageOwnSummaries(owner.getId(), pageable);
        return PageResponse.of(result.getContent(), result);
    }
}