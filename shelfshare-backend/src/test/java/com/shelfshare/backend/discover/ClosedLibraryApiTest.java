package com.shelfshare.backend.discover;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

/*
 * A closed library (is_open_library = FALSE, the default) is invisible to everybody
 * except its owner, and looks exactly like something that does not exist.
 */
class ClosedLibraryApiTest extends AbstractIntegrationTest {

    private User owner;
    private User viewer;
    private Shelf shelf;
    private Book book;

    @BeforeEach
    void createClosedLibrary() {
        owner = createUser("closed"); // closed by default
        viewer = createUser("viewer");
        shelf = createShelf(owner, "Hidden");
        book = createBookOn(owner, shelf, "Secret");
        currentUser.set(viewer.getId());
    }

    @Test
    void closedProfileGivesTheSame404AsAnUnknownName() throws Exception {
        String unknown = "nobody_" + newId();

        MvcResult closed = get("/api/users/" + owner.getUsername());
        MvcResult missing = get("/api/users/" + unknown);

        assertThat(closed.getResponse().getStatus()).isEqualTo(404);
        assertThat(missing.getResponse().getStatus()).isEqualTo(404);
        assertThat(body(closed)).isEqualTo(body(missing));
        assertThat(body(closed)).doesNotContain(owner.getUsername());
    }

    @Test
    void shelfAndBookOfAClosedLibraryLookLikeMissingIds() throws Exception {
        assertHiddenLikeMissing("/api/shelves/%s", shelf.getId());
        assertHiddenLikeMissing("/api/shelves/%s/books", shelf.getId());
        assertHiddenLikeMissing("/api/books/%s", book.getId());
    }

    @Test
    void theOwnerStillSeesOwnClosedLibrary() throws Exception {
        currentUser.set(owner.getId());

        assertThat(get("/api/shelves/" + shelf.getId()).getResponse().getStatus()).isEqualTo(200);
        assertThat(get("/api/shelves/" + shelf.getId() + "/books").getResponse().getStatus()).isEqualTo(200);
        assertThat(get("/api/books/" + book.getId()).getResponse().getStatus()).isEqualTo(200);
    }

    @Test
    void reopeningRestoresAccessAndClosingChangesNothing() throws Exception {
        String before = snapshot();
        assertThat(get("/api/shelves/" + shelf.getId() + "/books").getResponse().getStatus()).isEqualTo(404);

        jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", owner.getId());
        MvcResult open = get("/api/shelves/" + shelf.getId() + "/books");
        assertThat(open.getResponse().getStatus()).isEqualTo(200);
        assertThat(body(open)).contains(book.getId());
        assertThat(get("/api/books/" + book.getId()).getResponse().getStatus()).isEqualTo(200);

        jdbc.update("UPDATE users SET is_open_library = FALSE WHERE id = ?", owner.getId());
        assertThat(get("/api/shelves/" + shelf.getId() + "/books").getResponse().getStatus()).isEqualTo(404);

        assertThat(snapshot()).isEqualTo(before);
    }

    // ---------- helpers ----------

    /* The hidden id and a random id must give the same status and the same body (ids replaced). */
    private void assertHiddenLikeMissing(String pathTemplate, String realId) throws Exception {
        String random = newId();
        MvcResult hidden = get(pathTemplate.formatted(realId));
        MvcResult missing = get(pathTemplate.formatted(random));

        assertThat(hidden.getResponse().getStatus()).isEqualTo(404);
        assertThat(missing.getResponse().getStatus()).isEqualTo(404);
        assertThat(body(hidden).replace(realId, "<id>")).isEqualTo(body(missing).replace(random, "<id>"));
    }

    /* Everything the owner stored, as one string: closing and reopening must not touch it. */
    private String snapshot() {
        return jdbc.queryForList("SELECT id, title, status, price FROM books WHERE owner_id = ?", owner.getId())
                + "|" + jdbc.queryForList("SELECT id, name FROM shelves WHERE owner_id = ?", owner.getId())
                + "|" + jdbc.queryForList("SELECT book_id, shelf_id FROM book_shelf WHERE owner_id = ?",
                        owner.getId());
    }

    private MvcResult get(String url) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(url)).andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }
}