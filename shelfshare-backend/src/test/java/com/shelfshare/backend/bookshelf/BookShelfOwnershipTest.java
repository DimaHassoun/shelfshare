package com.shelfshare.backend.bookshelf;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

/*
 * A is always the caller. B owns the target of each attack.
 * Every denied request must (1) give 404, (2) look exactly like a request for a
 * random id, (3) change nothing in the database.
 */
class BookShelfOwnershipTest extends AbstractIntegrationTest {

    private static final String BOOK_JSON = """
            {"title":"New","author":"Author","description":"Description",
             "genres":["FANTASY"],"condition":"GOOD","status":"DISPLAY","price":null}
            """;

    private User userA;
    private User userB;
    private Shelf shelfA;
    private Shelf shelfA2; // a second shelf of A, a valid move target
    private Shelf shelfB;
    private Book bookA;
    private Book bookB;

    @BeforeEach
    void createTwoUsers() {
        userA = createUser("a");
        userB = createUser("b");
        // B has an open library, so A may read B's shelf (the "other side" test).
        jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", userB.getId());
        shelfA = createShelf(userA, "Shelf A");
        shelfA2 = createShelf(userA, "Shelf A2");
        shelfB = createShelf(userB, "Shelf B");
        bookA = createBookOn(userA, shelfA, "Title A");
        bookB = createBookOn(userB, shelfB, "Title B");
        currentUser.set(userA.getId());
    }

    // ---------- Part 2: every attack gives the same 404 as a missing id ----------

    @Test
    void aCannotPlaceBsBookOnAsShelf() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(bookB.getId(), random,
                () -> putLink(shelfA.getId(), bookB.getId()),
                () -> putLink(shelfA.getId(), random));
    }

    @Test
    void aCannotPlaceOwnBookOnBsShelf() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(shelfB.getId(), random,
                () -> putLink(shelfB.getId(), bookA.getId()),
                () -> putLink(random, bookA.getId()));
    }

    @Test
    void aCannotMoveOwnBookFromBsShelf() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(shelfB.getId(), random,
                () -> move(bookA.getId(), shelfB.getId(), shelfA2.getId()),
                () -> move(bookA.getId(), random, shelfA2.getId()));
    }

    @Test
    void aCannotMoveBsBook() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(bookB.getId(), random,
                () -> move(bookB.getId(), shelfA.getId(), shelfA2.getId()),
                () -> move(random, shelfA.getId(), shelfA2.getId()));
    }

    @Test
    void aCannotCreateBookOnBsShelf() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(shelfB.getId(), random,
                () -> createBook(shelfB.getId(), BOOK_JSON),
                () -> createBook(random, BOOK_JSON));
    }

    @Test
    void aCannotUnlinkBsBook() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(bookB.getId(), random,
                () -> unlink(shelfB.getId(), bookB.getId()),
                () -> unlink(shelfB.getId(), random));
    }

    @Test
    void aCannotDeleteBsBook() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(bookB.getId(), random,
                () -> deleteBook(bookB.getId()),
                () -> deleteBook(random));
    }

    @Test
    void aCannotDeleteBsShelf() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(shelfB.getId(), random,
                () -> deleteShelf(shelfB.getId()),
                () -> deleteShelf(random));
    }

    @Test
    void aCannotUpdateBsBook() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(bookB.getId(), random,
                () -> updateBook(bookB.getId(), BOOK_JSON),
                () -> updateBook(random, BOOK_JSON));
    }

    // ---------- Part 3: the other side ----------

    @Test
    void aCanReadBsShelf() throws Exception {
        MvcResult result = get("/api/shelves/" + shelfB.getId() + "/books");

        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(result.getResponse().getContentAsString()).contains(bookB.getId());
    }

    @Test
    void virtualAllBooksIdGives400() throws Exception {
        MvcResult result = get("/api/shelves/all-books/books");

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void extraOwnerIdFieldGives400AndWritesNothing() throws Exception {
        String before = snapshot();
        String json = """
                {"title":"New","author":"Author","description":"Description",
                 "genres":["FANTASY"],"condition":"GOOD","status":"DISPLAY",
                 "price":null,"ownerId":"%s"}
                """.formatted(userB.getId());

        MvcResult result = createBook(shelfA.getId(), json);

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat(snapshot()).isEqualTo(before);
    }

    // ---------- Positive controls: the harness really can succeed ----------

    @Test
    void aCanPlaceOwnBookOnOwnShelf() throws Exception {
        MvcResult result = putLink(shelfA2.getId(), bookA.getId());

        assertThat(result.getResponse().getStatus()).isEqualTo(204);
        assertThat(bookShelfRepository.countByShelf(shelfA2)).isEqualTo(1);
    }

    @Test
    void aCanMoveOwnBookBetweenOwnShelves() throws Exception {
        MvcResult result = move(bookA.getId(), shelfA.getId(), shelfA2.getId());

        assertThat(result.getResponse().getStatus()).isEqualTo(204);
        assertThat(bookShelfRepository.countByShelf(shelfA)).isZero();
        assertThat(bookShelfRepository.countByShelf(shelfA2)).isEqualTo(1);
    }

    // ---------- helpers ----------

    @FunctionalInterface
    private interface Call {
        MvcResult run() throws Exception;
    }

    /*
     * Runs the foreign-id call and the random-id call. Both must give 404 with
     * the same body (the id itself is replaced, because our message echoes it),
     * and the database must be identical before and after.
     */
    private void assertDeniedLikeMissing(String foreignId, String randomId,
            Call foreign, Call missing) throws Exception {
        String before = snapshot();

        MvcResult foreignResult = foreign.run();
        MvcResult missingResult = missing.run();

        assertThat(foreignResult.getResponse().getStatus()).isEqualTo(404);
        assertThat(missingResult.getResponse().getStatus()).isEqualTo(404);
        assertThat(body(foreignResult).replace(foreignId, "<id>"))
                .isEqualTo(body(missingResult).replace(randomId, "<id>"));
        assertThat(snapshot()).isEqualTo(before);
    }

    /*
     * Every row that belongs to A or B, as one string, so "nothing written" is one
     * comparison.
     */
    private String snapshot() {
        String a = userA.getId();
        String b = userB.getId();
        return jdbc.queryForList(
                "SELECT id, owner_id, title, author, description, book_condition, status, price "
                        + "FROM books WHERE owner_id IN (?, ?) ORDER BY id",
                a, b)
                + "|"
                + jdbc.queryForList(
                        "SELECT id, owner_id, name FROM shelves WHERE owner_id IN (?, ?) ORDER BY id", a, b)
                + "|"
                + jdbc.queryForList(
                        "SELECT book_id, shelf_id, owner_id FROM book_shelf WHERE owner_id IN (?, ?) "
                                + "ORDER BY book_id, shelf_id",
                        a, b)
                + "|"
                + jdbc.queryForList(
                        "SELECT bg.book_id, bg.genre FROM book_genres bg "
                                + "JOIN books book ON book.id = bg.book_id "
                                + "WHERE book.owner_id IN (?, ?) ORDER BY bg.book_id, bg.genre",
                        a, b);
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    private MvcResult get(String url) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(url)).andReturn();
    }

    private MvcResult putLink(String shelfId, String bookId) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put("/api/shelves/{s}/books/{b}", shelfId, bookId))
                .andReturn();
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

    private MvcResult createBook(String shelfId, String json) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.post("/api/shelves/{s}/books", shelfId)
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