package com.shelfshare.backend.discover;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.PersistenceContext;

class DiscoverApiTest extends AbstractIntegrationTest {

    @Autowired
    EntityManagerFactory emf;
    @PersistenceContext
    EntityManager em;

    /*
     * Known starting point: only the demo user ('1') remains, so page contents are
     * predictable.
     */
    @BeforeEach
    void cleanDatabase() {
        jdbc.update("DELETE FROM book_shelf");
        jdbc.update("DELETE FROM book_genres");
        jdbc.update("DELETE FROM books");
        jdbc.update("DELETE FROM shelves");
        jdbc.update("UPDATE users SET featured_address_id = NULL");
        jdbc.update("DELETE FROM pickup_addresses");
        jdbc.update("DELETE FROM users WHERE id <> '1'");
    }

    private void addBook(User owner, BookStatus status) {
        bookRepository.save(new Book(owner, "T", "A", "D", Set.of(Genre.FANTASY),
                BookCondition.GOOD, status, status == BookStatus.FOR_SALE ? java.math.BigDecimal.TEN : null));
    }

    private User userWithBooks(String prefix, int giveaway, int display) {
        User u = createUser(prefix);
        jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", u.getId());
        for (int i = 0; i < giveaway; i++)
            addBook(u, BookStatus.GIVEAWAY);
        for (int i = 0; i < display; i++)
            addBook(u, BookStatus.DISPLAY);
        return u;
    }

    @Test
    void cardCountsOnlyGiveawayBooks_andHasNoPrivateFields() throws Exception {
        User u = userWithBooks("card", 2, 1);

        mvc.perform(get("/api/users").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.username=='" + u.getUsername() + "')].freeBookCount").value(2))
                .andExpect(jsonPath("$.items[0].id").doesNotExist())
                .andExpect(jsonPath("$.items[0].instagramHandle").doesNotExist())
                .andExpect(jsonPath("$.items[0].featuredAddressId").doesNotExist())
                .andExpect(jsonPath("$.items[0].street").doesNotExist());
    }

    @Test
    void invalidParametersGive400() throws Exception {
        mvc.perform(get("/api/users").param("size", "51")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/users").param("page", "-1")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/users").param("sort", "PASSWORD")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/users").param("direction", "SIDEWAYS")).andExpect(status().isBadRequest());
    }

    @Test
    void allSortKeysWork() throws Exception {
        userWithBooks("s", 1, 0);
        for (UserSort sort : UserSort.values()) {
            mvc.perform(get("/api/users").param("sort", sort.name()))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void closedLibraryIsNotListed_andTotalMatches() throws Exception {
        User open = userWithBooks("open", 1, 0);
        User closed = createUser("closed"); // is_open_library = FALSE by default

        mvc.perform(get("/api/users").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.username=='" + open.getUsername() + "')]").isNotEmpty())
                .andExpect(jsonPath("$.items[?(@.username=='" + closed.getUsername() + "')]").isEmpty())
                .andExpect(jsonPath("$.total").value(1)); // demo user is closed too, DB was cleaned
    }

    @Test
    void totalIgnoresClosedLibraries_whenCountQueryRuns() throws Exception {
        userWithBooks("o1", 0, 0);
        userWithBooks("o2", 0, 0);
        createUser("closed"); // closed library, plus the closed demo user '1'

        // size=1 and two open users: the page is full, so Spring Data must run
        // countQuery
        mvc.perform(get("/api/users").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));
    }
}