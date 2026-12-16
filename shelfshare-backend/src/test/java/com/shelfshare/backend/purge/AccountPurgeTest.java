package com.shelfshare.backend.purge;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.bookshelf.BookShelf;
import com.shelfshare.backend.location.Location;
import com.shelfshare.backend.location.LocationRepository;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

/* The purge removes only due accounts, completely, in small chunks. The job itself is switched off in tests. */
class AccountPurgeTest extends AbstractIntegrationTest {

    @Autowired
    private PlatformTransactionManager txManager;
    @Autowired
    private LocationRepository locationRepository;

    private final ExecutorService executor = Executors.newFixedThreadPool(2);

    @AfterEach
    void stopExecutor() {
        executor.shutdownNow();
    }

    @Test
    void purgeRemovesEveryRowOfADueAccountAndLeavesOthersAlone() {
        User due = userWithData("due", 5, 3);
        markPending(due, Instant.now().minus(Duration.ofDays(16)));
        User active = userWithData("act", 4, 2);
        User fresh = userWithData("fresh", 4, 2);
        markPending(fresh, Instant.now().minus(Duration.ofDays(1)));
        long dueBefore = rowsOf(due);
        long activeBefore = rowsOf(active);
        long freshBefore = rowsOf(fresh);
        assertThat(dueBefore).isGreaterThan(10);

        // Chunk size 2: 5 books and 3 shelves need several chunks.
        new AccountPurgeService(jdbc, txManager, 2).purgeExpired(cutoff());

        assertThat(rowsOf(due)).isZero();
        assertThat(rowsOf(active)).isEqualTo(activeBefore);
        assertThat(rowsOf(fresh)).isEqualTo(freshBefore);
    }

    @Test
    void anUnexpiredPendingAccountIsUntouched() {
        User fresh = userWithData("fresh", 3, 2);
        markPending(fresh, Instant.now().minus(Duration.ofDays(14)));
        long before = rowsOf(fresh);

        new AccountPurgeService(jdbc, txManager, 2).purgeExpired(cutoff());

        assertThat(rowsOf(fresh)).isEqualTo(before);
        assertThat(jdbc.queryForObject("SELECT account_status FROM users WHERE id = ?", String.class,
                fresh.getId())).isEqualTo("PENDING_DELETION");
    }

    /*
     * Outcome set (written first): the account is due, so cancel never succeeds.
     * Allowed: cancel = 409 (it locked the row before the purge deleted it) or 404 (the user is already gone).
     * Never 200, never a half-deleted account: at the end every row of the user is gone.
     * Chunk size 1 makes the purge take many small transactions, so the cancel can arrive between them.
     */
    @RepeatedTest(10)
    void cancelAgainstPurgeOfADueAccountNeverLeavesAHalfDeletedAccount() throws Exception {
        User owner = userWithData("race", 3, 2);
        markPending(owner, Instant.now().minus(Duration.ofDays(16)));
        AccountPurgeService purge = new AccountPurgeService(jdbc, txManager, 1);
        CyclicBarrier start = new CyclicBarrier(2);

        Future<Integer> purgeResult = executor.submit(() -> {
            start.await(10, SECONDS);
            return purge.purgeExpired(cutoff());
        });
        Future<Integer> cancelStatus = executor.submit(() -> {
            currentUser.set(owner.getId());
            try {
                start.await(10, SECONDS);
                return mvc.perform(delete("/api/users/me/deletion-request")).andReturn().getResponse().getStatus();
            } finally {
                currentUser.clear();
            }
        });

        purgeResult.get(30, SECONDS);
        assertThat(cancelStatus.get(30, SECONDS)).isIn(404, 409);
        assertThat(rowsOf(owner)).isZero();
    }

    // ---------- helpers ----------

    private static Instant cutoff() {
        return Instant.now().minus(UserService.DELETION_GRACE_PERIOD);
    }

    /* An open user with the given number of books and shelves, a second link for the first book, and an address. */
    private User userWithData(String prefix, int books, int shelves) {
        User owner = createUser(prefix);
        List<Shelf> ownShelves = new ArrayList<>();
        for (int i = 0; i < shelves; i++) {
            ownShelves.add(createShelf(owner, "Shelf " + i));
        }
        Book first = null;
        for (int i = 0; i < books; i++) {
            Book book = createBookOn(owner, ownShelves.get(i % shelves), "Book " + i);
            if (first == null) {
                first = book;
            }
        }
        bookShelfRepository.save(new BookShelf(first, ownShelves.get(shelves - 1)));
        Location address = locationRepository.save(
                new Location(owner, findCityByNameEn("Haifa"), "Herzl", null, null));
        jdbc.update("UPDATE users SET featured_address_id = ?, is_open_library = TRUE WHERE id = ?",
                address.getId(), owner.getId());

        User claimPartner = createUser(prefix + "_claim_partner");
        Shelf partnerShelf = createShelf(claimPartner, "Claim partner shelf");
        Book partnerBook = createBookOn(claimPartner, partnerShelf, "Claim partner book");
        jdbc.update("UPDATE books SET status = 'FOR_SALE', price = 1.00 WHERE id = ?", partnerBook.getId());
        jdbc.update("INSERT INTO book_requests (id, book_id, requester_id, created_at) "
                + "VALUES (?, ?, ?, NOW(6))", newId(), partnerBook.getId(), owner.getId());
        jdbc.update("INSERT INTO book_requests (id, book_id, requester_id, created_at) "
                + "VALUES (?, ?, ?, NOW(6))", newId(), first.getId(), claimPartner.getId());
        return owner;
    }

    private void markPending(User user, Instant requestedAt) {
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = ? WHERE id = ?",
                LocalDateTime.ofInstant(requestedAt, ZoneOffset.UTC), user.getId());
    }

    /* Every row that belongs to the user, as one number. */
    private long rowsOf(User user) {
        String id = user.getId();
        return count("SELECT COUNT(*) FROM users WHERE id = ?", id)
                + count("SELECT COUNT(*) FROM books WHERE owner_id = ?", id)
                + count("SELECT COUNT(*) FROM book_requests WHERE requester_id = ?", id)
                + count("SELECT COUNT(*) FROM book_requests br JOIN books b ON b.id = br.book_id WHERE b.owner_id = ?", id)
                + count("SELECT COUNT(*) FROM shelves WHERE owner_id = ?", id)
                + count("SELECT COUNT(*) FROM book_shelf WHERE owner_id = ?", id)
                + count("SELECT COUNT(*) FROM pickup_addresses WHERE owner_id = ?", id)
                + count("SELECT COUNT(*) FROM book_genres bg JOIN books b ON b.id = bg.book_id WHERE b.owner_id = ?",
                        id);
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }
}