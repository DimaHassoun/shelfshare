package com.shelfshare.backend.discover;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

/*
 * An expired account is invisible to everybody else, even before the purge removes
 * it. The filter does not depend on demo mode: it only looks at demo_expires_at.
 */
class ExpiredAccountVisibilityTest extends AbstractIntegrationTest {

    @Test
    void anExpiredOpenLibraryLooksMissingToOtherUsers() throws Exception {
        User owner = openUser("exp");
        User viewer = createUser("viewer");
        Shelf shelf = createShelf(owner, "Shelf");
        Book book = createBookOn(owner, shelf, "Book");
        List<String> urls = List.of(
                "/api/users/" + owner.getUsername(),
                "/api/users/" + owner.getUsername() + "/shelves",
                "/api/shelves/" + shelf.getId(),
                "/api/shelves/" + shelf.getId() + "/books",
                "/api/books/" + book.getId());
        currentUser.set(viewer.getId());

        // Positive control: a future expiry hides nothing.
        expireAt(owner, nowUtc().plusHours(1));
        for (String url : urls) {
            assertThat(statusOf(url)).as(url).isEqualTo(200);
        }

        expireAt(owner, nowUtc().minusMinutes(1));
        for (String url : urls) {
            assertThat(statusOf(url)).as(url).isEqualTo(404);
        }
    }

    @Test
    void aBookOfAnExpiredOwnerCannotBeRequested() throws Exception {
        User owner = openUser("exp");
        User viewer = createUser("viewer");
        Book book = createBookOn(owner, createShelf(owner, "Shelf"), "Book");
        jdbc.update("UPDATE books SET status = 'GIVEAWAY' WHERE id = ?", book.getId());
        expireAt(owner, nowUtc().minusMinutes(1));
        currentUser.set(viewer.getId());

        mvc.perform(post("/api/books/" + book.getId() + "/requests"))
                .andExpect(status().isNotFound());

        assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM book_requests WHERE book_id = ?", Integer.class, book.getId()))
                .isZero();
    }

    /*
     * Query level only: the owner branch of the visibility query has no expiry
     * condition. With the real security chain an expired session gets 401 first
     * (covered by DemoAccountTest).
     */
    @Test
    void theOwnerBranchOfTheQueriesIgnoresExpiry() throws Exception {
        User owner = openUser("exp");
        Shelf shelf = createShelf(owner, "Shelf");
        Book book = createBookOn(owner, shelf, "Book");
        expireAt(owner, nowUtc().minusMinutes(1));
        currentUser.set(owner.getId());

        assertThat(statusOf("/api/shelves/" + shelf.getId())).isEqualTo(200);
        assertThat(statusOf("/api/shelves/" + shelf.getId() + "/books")).isEqualTo(200);
        assertThat(statusOf("/api/books/" + book.getId())).isEqualTo(200);
    }

    /* size=1 makes the page full, so the count query runs and must filter too. */
    @Test
    void discoverBooksExcludesExpiredOwnersFromPageAndTotal() throws Exception {
        String tag = tag();
        User live = openUser("live");
        User expired = openUser("expired");
        createBookOn(live, createShelf(live, "Shelf"), tag + " live");
        // Created second, so without the filter it would be first (newest first).
        createBookOn(expired, createShelf(expired, "Shelf"), tag + " expired");
        expireAt(live, nowUtc().plusHours(1));
        expireAt(expired, nowUtc().minusMinutes(1));
        currentUser.set(createUser("viewer").getId());

        mvc.perform(get("/api/books").param("q", tag).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].title").value(tag + " live"))
                .andExpect(jsonPath("$.total").value(1));
    }

    @Test
    void discoverUsersExcludesExpiredOwnersFromPageAndTotal() throws Exception {
        String tag = tag();
        // Default sort is by username: the expired one would come first.
        User expired = openUser(tag + "a");
        User live = openUser(tag + "b");
        expireAt(expired, nowUtc().minusMinutes(1));
        expireAt(live, nowUtc().plusHours(1));
        currentUser.set(createUser("viewer").getId());

        mvc.perform(get("/api/users").param("q", tag).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].username").value(live.getUsername()))
                .andExpect(jsonPath("$.total").value(1));
    }

    // ---------- helpers ----------

    private User openUser(String prefix) {
        User user = createUser(prefix);
        jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", user.getId());
        return user;
    }

    private void expireAt(User user, LocalDateTime utc) {
        jdbc.update("UPDATE users SET demo_expires_at = ? WHERE id = ?", utc, user.getId());
    }

    private static LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    private static String tag() {
        return "x" + newId().substring(0, 6);
    }

    private int statusOf(String url) throws Exception {
        return mvc.perform(get(url)).andReturn().getResponse().getStatus();
    }
}
