package com.shelfshare.backend.bookshelf;

import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeoutException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.DefaultTransactionDefinition;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

/*
 * Races (barrier, repeated, outcome SETS) and lock waits (lock-holder, deterministic).
 * Every test creates its own data, so repetitions never share rows.
 */
class BookShelfConcurrencyTest extends AbstractIntegrationTest {

    private static final int REPEATS = 20;

    private static final String BOOK_JSON = """
            {"title":"New","author":"Author","description":"Description",
             "genres":["FANTASY"],"condition":"GOOD","status":"DISPLAY","price":null}
            """;

    @Autowired
    private PlatformTransactionManager txManager;

    private final ExecutorService executor = Executors.newFixedThreadPool(2);

    @AfterEach
    void stopExecutor() {
        executor.shutdownNow();
    }

    @FunctionalInterface
    private interface Call {
        MvcResult run() throws Exception;
    }

    // =====================================================================
    // Part B, races (barrier)
    // =====================================================================

    /* Item 1. Allowed: exactly one 204 and one 409; exactly one link left. */
    @RepeatedTest(REPEATS)
    void twoUnlinksOnDifferentShelvesLeaveExactlyOneLink() throws Exception {
        User owner = createUser("u");
        Shelf s1 = createShelf(owner, "S1");
        Shelf s2 = createShelf(owner, "S2");
        Book book = bookOnShelves(owner, s1, s2);

        List<Integer> statuses = race(owner,
                () -> unlink(s1.getId(), book.getId()),
                () -> unlink(s2.getId(), book.getId()));

        assertThat(statuses).containsExactlyInAnyOrder(204, 409);
        assertThat(linksOfBook(book)).isEqualTo(1);
    }

    /*
     * Item 2. statuses = [delete shelf, place book].
     * Allowed: [204, 404] (delete first) or [409, 204] (place first). Never a 500.
     */
    @RepeatedTest(REPEATS)
    void deleteShelfAgainstPlaceBookNeverGives500AndNeverOrphansALink() throws Exception {
        User owner = createUser("u");
        Shelf s1 = createShelf(owner, "S1");
        Shelf target = createShelf(owner, "Target");
        Book book = bookOnShelves(owner, s1);

        List<Integer> statuses = race(owner,
                () -> deleteShelf(target.getId()),
                () -> putLink(target.getId(), book.getId()));

        boolean deleteWon = statuses.equals(List.of(204, 404));
        boolean placeWon = statuses.equals(List.of(409, 204));
        assertThat(deleteWon || placeWon).as("statuses=" + statuses).isTrue();

        long orphanLinks = count("SELECT COUNT(*) FROM book_shelf bs "
                + "LEFT JOIN shelves s ON s.id = bs.shelf_id WHERE s.id IS NULL");
        assertThat(orphanLinks).isZero();
        assertThat(linksOfBook(book)).isGreaterThanOrEqualTo(1);

        long shelfRows = count("SELECT COUNT(*) FROM shelves WHERE id = ?", target.getId());
        if (deleteWon) {
            assertThat(shelfRows).isZero();
        } else {
            assertThat(shelfRows).isEqualTo(1);
            assertThat(linksOfShelf(target)).isEqualTo(1);
        }
    }

    /* Item 3. Exactly one 204 and one 404. */
    @RepeatedTest(REPEATS)
    void twoDeletesOfTheSameBookGiveOne204AndOne404() throws Exception {
        User owner = createUser("u");
        Shelf s1 = createShelf(owner, "S1");
        Book book = bookOnShelves(owner, s1);

        List<Integer> statuses = race(owner,
                () -> deleteBook(book.getId()),
                () -> deleteBook(book.getId()));

        assertThat(statuses).containsExactlyInAnyOrder(204, 404);
        assertThat(count("SELECT COUNT(*) FROM books WHERE id = ?", book.getId())).isZero();
        assertThat(linksOfBook(book)).isZero();
    }

    /*
     * Item 4. Book on S1 and S2. statuses = [move S1->S3, unlink S1].
     * Allowed: [204, 404] (move first, unlink finds no S1 link)
     *      or  [404, 204] (unlink first, move finds no S1 link).
     */
    @RepeatedTest(REPEATS)
    void moveAgainstUnlinkOfTheSameSourceShelf() throws Exception {
        User owner = createUser("u");
        Shelf s1 = createShelf(owner, "S1");
        Shelf s2 = createShelf(owner, "S2");
        Shelf s3 = createShelf(owner, "S3");
        Book book = bookOnShelves(owner, s1, s2);

        List<Integer> statuses = race(owner,
                () -> move(book.getId(), s1.getId(), s3.getId()),
                () -> unlink(s1.getId(), book.getId()));

        boolean moveWon = statuses.equals(List.of(204, 404));
        boolean unlinkWon = statuses.equals(List.of(404, 204));
        assertThat(moveWon || unlinkWon).as("statuses=" + statuses).isTrue();

        assertThat(linksOnShelf(book, s1)).isZero();
        assertThat(linksOnShelf(book, s2)).isEqualTo(1);
        assertThat(linksOnShelf(book, s3)).isEqualTo(moveWon ? 1 : 0);
        assertThat(linksOfBook(book)).isEqualTo(moveWon ? 2 : 1);
    }

    // =====================================================================
    // Part B, lock holder (deterministic)
    // =====================================================================

    /* Item 5a. PUT waits while the book row is locked, then succeeds. */
    @Test
    void putWaitsForTheBookLockThenSucceeds() throws Exception {
        User owner = createUser("u");
        Shelf shelf = createShelf(owner, "S1");
        Book book = bookOnShelves(owner, shelf);

        TransactionStatus holder = holdBookLock(book);
        Future<MvcResult> pending = executor.submit(() -> asUser(owner, () -> updateBook(book.getId(), BOOK_JSON)));
        try {
            assertThrows(TimeoutException.class, () -> pending.get(500, MILLISECONDS));
        } finally {
            txManager.commit(holder);
        }

        assertThat(pending.get(5, SECONDS).getResponse().getStatus()).isEqualTo(200);
        assertThat(jdbc.queryForObject("SELECT title FROM books WHERE id = ?", String.class, book.getId()))
                .isEqualTo("New");
    }

    /* Item 5b. DELETE waits while the book row is locked, then succeeds. */
    @Test
    void deleteWaitsForTheBookLockThenSucceeds() throws Exception {
        User owner = createUser("u");
        Shelf shelf = createShelf(owner, "S1");
        Book book = bookOnShelves(owner, shelf);

        TransactionStatus holder = holdBookLock(book);
        Future<MvcResult> pending = executor.submit(() -> asUser(owner, () -> deleteBook(book.getId())));
        try {
            assertThrows(TimeoutException.class, () -> pending.get(500, MILLISECONDS));
        } finally {
            txManager.commit(holder);
        }

        assertThat(pending.get(5, SECONDS).getResponse().getStatus()).isEqualTo(204);
        assertThat(count("SELECT COUNT(*) FROM books WHERE id = ?", book.getId())).isZero();
    }

    /* Item 6. Lock held longer than innodb_lock_wait_timeout (2 s) -> 503 + Retry-After, no SQL text. */
    @Test
    void lockTimeoutGives503WithRetryAfterAndNoSqlInTheBody() throws Exception {
        User owner = createUser("u");
        Shelf shelf = createShelf(owner, "S1");
        Book book = bookOnShelves(owner, shelf);

        TransactionStatus holder = holdBookLock(book);
        MvcResult result;
        try {
            result = executor.submit(() -> asUser(owner, () -> updateBook(book.getId(), BOOK_JSON)))
                    .get(15, SECONDS);
        } finally {
            txManager.commit(holder);
        }

        assertThat(result.getResponse().getStatus()).isEqualTo(503);
        assertThat(result.getResponse().getHeader("Retry-After")).isEqualTo("1");
        String body = result.getResponse().getContentAsString().toLowerCase();
        assertThat(body).doesNotContain("select", "for update", "innodb", "sql", "lock wait", "books");
        assertThat(jdbc.queryForObject("SELECT title FROM books WHERE id = ?", String.class, book.getId()))
                .isEqualTo("Title");
    }

    // =====================================================================
    // helpers
    // =====================================================================

    /* Two threads, both acting as the owner, released together by a barrier. Result order = argument order. */
    private List<Integer> race(User user, Call first, Call second) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        Future<Integer> f1 = executor.submit(() -> asUser(user, () -> {
            start.await(10, SECONDS);
            return first.run().getResponse().getStatus();
        }));
        Future<Integer> f2 = executor.submit(() -> asUser(user, () -> {
            start.await(10, SECONDS);
            return second.run().getResponse().getStatus();
        }));
        return List.of(f1.get(30, SECONDS), f2.get(30, SECONDS));
    }

    /* The ThreadLocal caller belongs to the running thread, so each task sets and clears its own. */
    private <T> T asUser(User user, Callable<T> call) throws Exception {
        currentUser.set(user.getId());
        try {
            return call.call();
        } finally {
            currentUser.clear();
        }
    }

    /* The test thread opens a transaction and locks the row; JdbcTemplate joins it. */
    private TransactionStatus holdBookLock(Book book) {
        TransactionStatus tx = txManager.getTransaction(new DefaultTransactionDefinition());
        try {
            jdbc.queryForObject("SELECT id FROM books WHERE id = ? FOR UPDATE", String.class, book.getId());
        } catch (RuntimeException e) {
            txManager.rollback(tx);
            throw e;
        }
        return tx;
    }

    private Book bookOnShelves(User owner, Shelf first, Shelf... more) {
        Book book = createBookOn(owner, first, "Title");
        for (Shelf shelf : more) {
            bookShelfRepository.save(new BookShelf(book, shelf));
        }
        return book;
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }

    private long linksOfBook(Book book) {
        return count("SELECT COUNT(*) FROM book_shelf WHERE book_id = ?", book.getId());
    }

    private long linksOfShelf(Shelf shelf) {
        return count("SELECT COUNT(*) FROM book_shelf WHERE shelf_id = ?", shelf.getId());
    }

    private long linksOnShelf(Book book, Shelf shelf) {
        return count("SELECT COUNT(*) FROM book_shelf WHERE book_id = ? AND shelf_id = ?",
                book.getId(), shelf.getId());
    }

    private MvcResult putLink(String shelfId, String bookId) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put("/api/shelves/{s}/books/{b}", shelfId, bookId)).andReturn();
    }

    private MvcResult unlink(String shelfId, String bookId) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.delete("/api/shelves/{s}/books/{b}", shelfId, bookId))
                .andReturn();
    }

    private MvcResult move(String bookId, String fromShelfId, String toShelfId) throws Exception {
        String json = """
                {"fromShelfId":"%s","toShelfId":"%s"}
                """.formatted(fromShelfId, toShelfId);
        return mvc.perform(MockMvcRequestBuilders.post("/api/shelves/books/{b}/move", bookId)
                .contentType(MediaType.APPLICATION_JSON).content(json)).andReturn();
    }

    private MvcResult deleteBook(String bookId) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.delete("/api/books/{id}", bookId)).andReturn();
    }

    private MvcResult deleteShelf(String shelfId) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.delete("/api/shelves/{id}", shelfId)).andReturn();
    }

    private MvcResult updateBook(String bookId, String json) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put("/api/books/{id}", bookId)
                .contentType(MediaType.APPLICATION_JSON).content(json)).andReturn();
    }
}