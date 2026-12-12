package com.shelfshare.backend.book;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.user.User;

@Service
public class BookService {
    static final String MSG_BOOK_NOT_FOUND = "Book was not found";
    private final BookRepository bookRepository;
    private final CurrentUser currentUser;

    public BookService(BookRepository bookRepository, CurrentUser currentUser) {
        this.bookRepository = bookRepository;
        this.currentUser = currentUser;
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
        Book visible = bookRepository.findVisibleWithGenresById(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException(MSG_BOOK_NOT_FOUND));
        return locked.getId().equals(visible.getId()) ? locked : visible;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void markAsDisplay(Book book) {
        book.markAsDisplay();
    }

    @Transactional(readOnly = true)
    public BookResponse getById(String id) {
        return BookResponse.from(bookRepository.findVisibleWithGenresById(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Book", id)));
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
}