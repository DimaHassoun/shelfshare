package com.shelfshare.backend.book;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;
import com.shelfshare.backend.common.SearchPattern;
import com.shelfshare.backend.user.User;

@Service
public class BookService {
    static final String MSG_BOOK_NOT_FOUND = "Book was not found";
    private final BookRepository bookRepository;
    private final CurrentUser currentUser;
    private final Clock clock;

    public BookService(BookRepository bookRepository, CurrentUser currentUser, Clock clock) {
        this.bookRepository = bookRepository;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    /*
     * A book must never exist without a shelf, so creation only makes sense inside
     * the caller's transaction (BookShelfService.createBookOnShelf).
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public Book create(User owner, BookRequest request) {
        Book book = new Book(owner, request.title(), request.author(), request.description(), request.genres(),
                request.condition(), request.status(), request.price());
        return bookRepository.save(book);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Book getOwnedByIdForUpdate(String id) {
        return bookRepository.findByIdAndOwner_IdForUpdate(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException(MSG_BOOK_NOT_FOUND));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Book getVisibleForUpdate(String id) {
        Book locked = bookRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException(MSG_BOOK_NOT_FOUND));
        Book visible = bookRepository.findVisibleWithGenresById(id, currentUser.id(), Instant.now(clock))
                .orElseThrow(() -> new ResourceNotFoundException(MSG_BOOK_NOT_FOUND));
        return locked.getId().equals(visible.getId()) ? locked : visible;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void markAsDisplay(Book book) {
        book.markAsDisplay();
    }

    @Transactional(readOnly = true)
    public BookResponse getById(String id) {
        return BookResponse.from(bookRepository.findVisibleWithGenresById(id, currentUser.id(), Instant.now(clock))
                .orElseThrow(() -> new ResourceNotFoundException("Book", id)));
    }

    @Transactional(readOnly = true)
    public PageResponse<BookResponse> getOwnBooks(int page, int size, BookSort sort,
            Sort.Direction direction, BookStatus status, Genre genre, String search) {
        Pageable pageable = PageRules.of(page, size, sort.toSort(direction));
        String pattern = SearchPattern.of(search);

        Page<String> ids = bookRepository.pageBookIds(
                currentUser.id(), status, genre, pattern, pageable);
        if (ids.isEmpty()) {
            return PageResponse.of(List.of(), ids);
        }

        Map<String, Book> byId = new HashMap<>();
        for (Book book : bookRepository.findWithGenresByIdIn(ids.getContent())) {
            byId.put(book.getId(), book);
        }

        List<BookResponse> items = ids.getContent().stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(BookResponse::from)
                .toList();
        return PageResponse.of(items, ids);
    }

    @Transactional
    public BookResponse update(String id, BookRequest bookRequest) {
        Book book = getOwnedByIdForUpdate(id);

        book.updateDetails(bookRequest.title(), bookRequest.author(), bookRequest.description(), bookRequest.genres(),
                bookRequest.condition(),
                bookRequest.status(), bookRequest.price());
        return BookResponse.from(book);
    }

    @Transactional
    public void delete(String id) {
        Book toDelete = getOwnedByIdForUpdate(id);
        bookRepository.delete(toDelete);
    }

    /*
     * Loads full responses (with genres) for a page of ids that another feature
     * already selected and authorized, in the SAME order as the id list.
     * Callers must pass ids that came from a visibility-checked query.
     */
    @Transactional(readOnly = true)
    public List<BookResponse> getResponsesInOrder(List<String> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<String, Book> byId = new HashMap<>();
        for (Book book : bookRepository.findWithGenresByIdIn(ids)) {
            byId.put(book.getId(), book);
        }
        return ids.stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(BookResponse::from)
                .toList();
    }
}