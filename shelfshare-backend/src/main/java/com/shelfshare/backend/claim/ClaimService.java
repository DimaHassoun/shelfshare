package com.shelfshare.backend.claim;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookService;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Service
public class ClaimService {
    static final String MSG_NOT_FOUND = "Claim was not found";
    static final String MSG_ALREADY_REQUESTED = "You already requested this book";
    static final String MSG_REQUEST_LIMIT = "You have reached the open request limit";
    static final String MSG_OWN_BOOK = "You cannot request your own book";
    static final String MSG_BOOK_NOT_REQUESTABLE = "This book is not requestable";
    public static final int REQUEST_LIMIT = 20;

    private final ClaimRepository claimRepository;
    private final UserService userService;
    private final BookService bookService;
    private final CurrentUser currentUser;
    private final ApplicationEventPublisher events;

    public ClaimService(ClaimRepository claimRepository, UserService userService, BookService bookService,
            CurrentUser currentUser, ApplicationEventPublisher events) {
        this.claimRepository = claimRepository;
        this.userService = userService;
        this.bookService = bookService;
        this.currentUser = currentUser;
        this.events = events;
    }

    @Transactional
    public void create(String bookId) {
        User requester = userService.getByIdForUpdate();
        Book book = bookService.getVisibleForUpdate(bookId);

        if (book.getOwnerId().equals(requester.getId())) {
            throw new ConflictException(MSG_OWN_BOOK, ErrorCodes.OWN_BOOK);
        }
        if (book.getStatus() == BookStatus.DISPLAY) {
            throw new ConflictException(MSG_BOOK_NOT_REQUESTABLE, ErrorCodes.BOOK_NOT_REQUESTABLE);
        }
        if (claimRepository.existsByBook_IdAndRequester_Id(bookId, requester.getId())) {
            throw new ConflictException(MSG_ALREADY_REQUESTED, ErrorCodes.ALREADY_REQUESTED);
        }
        if (claimRepository.countByRequester_Id(requester.getId()) >= REQUEST_LIMIT) {
            throw new ConflictException(MSG_REQUEST_LIMIT, ErrorCodes.REQUEST_LIMIT);
        }
        try {
            claimRepository.saveAndFlush(new Claim(book, requester));
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException(MSG_ALREADY_REQUESTED, ErrorCodes.ALREADY_REQUESTED);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<IncomingClaimResponse> getIncoming(int page, int size) {
        Pageable pageable = PageRules.of(page, size);
        Page<IncomingClaimResponse> incoming =
                claimRepository.pageIncoming(currentUser.id(), pageable);
        return PageResponse.of(incoming.getContent(), incoming);
    }

    @Transactional
    public void accept(String claimId) {
        String bookId = claimRepository.findIncomingBookId(claimId, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException(MSG_NOT_FOUND));
        Book book = bookService.getOwnedByIdForUpdate(bookId);
        Claim claim = claimRepository.findByIdForUpdate(claimId)
                .orElseThrow(() -> new ResourceNotFoundException(MSG_NOT_FOUND));

        if (book.getStatus() == BookStatus.DISPLAY) {
            throw new ConflictException(MSG_BOOK_NOT_REQUESTABLE, ErrorCodes.BOOK_NOT_REQUESTABLE);
        }

        String requesterId = claim.getRequesterId();
        String ownerId = book.getOwnerId();
        String title = book.getTitle();
        String author = book.getAuthor();

        bookService.markAsDisplay(book);
        claimRepository.deleteByBookId(bookId);
        events.publishEvent(new ClaimAccepted(requesterId, ownerId, title, author));
    }
}
