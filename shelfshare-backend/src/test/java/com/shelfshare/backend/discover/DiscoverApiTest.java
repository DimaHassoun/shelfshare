package com.shelfshare.backend.discover;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.springframework.beans.factory.annotation.Autowired;

import com.shelfshare.backend.location.Location;
import com.shelfshare.backend.location.LocationRepository;
import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class DiscoverApiTest extends AbstractIntegrationTest {

    /*
     * Known starting point: only the demo user ('1') remains, so page contents are
     * predictable.
     */
    private User viewer;

    @Autowired
    private LocationRepository locationRepository;

    @BeforeEach
    void cleanDatabase() {
        jdbc.update("DELETE FROM book_requests"); // claims reference books and users
        jdbc.update("DELETE FROM book_shelf");
        jdbc.update("DELETE FROM book_genres");
        jdbc.update("DELETE FROM books");
        jdbc.update("DELETE FROM shelves");
        jdbc.update("UPDATE users SET featured_address_id = NULL");
        jdbc.update("DELETE FROM pickup_addresses");
        jdbc.update("DELETE FROM users WHERE id <> '1'");
        viewer = createUser("viewer"); // closed by default, so it never changes a total
        currentUser.set(viewer.getId());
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

    @Test
    void callerIsNotInTheirOwnList() throws Exception {
        User me = userWithBooks("me", 1, 0); // open library
        User other = userWithBooks("other", 1, 0);
        currentUser.set(me.getId());

        mvc.perform(get("/api/users").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.username=='" + me.getUsername() + "')]").isEmpty())
                .andExpect(jsonPath("$.items[?(@.username=='" + other.getUsername() + "')]").isNotEmpty())
                .andExpect(jsonPath("$.total").value(1));
    }

    // ---------- city filter ----------

    private User openUserInCity(String prefix, String cityNameEn, boolean featured) {
        User u = userWithBooks(prefix, 0, 0);
        Location loc = locationRepository.save(
                new Location(u, findCityByNameEn(cityNameEn), "SecretStreet", "7", null));
        if (featured) {
            jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", loc.getId(), u.getId());
        }
        return u;
    }

    private int haifa() {
        return findCityByNameEn("Haifa").getCode();
    }

    @Test
    void cityFilterMatchesOnlyTheFeaturedCity() throws Exception {
        User featured = openUserInCity("hf", "Haifa", true);
        User notFeatured = openUserInCity("nf", "Haifa", false); // has a Haifa address, but it is private
        User other = openUserInCity("jr", "Jerusalem", true);
        userWithBooks("noloc", 0, 0); // no location at all

        mvc.perform(get("/api/users").param("cityCode", String.valueOf(haifa())).param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.username=='" + featured.getUsername() + "')]").isNotEmpty())
                .andExpect(jsonPath("$.items[?(@.username=='" + notFeatured.getUsername() + "')]").isEmpty())
                .andExpect(jsonPath("$.items[?(@.username=='" + other.getUsername() + "')]").isEmpty())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].street").doesNotExist());
    }

    @Test
    void unknownCityCodeGivesAnEmptyPage() throws Exception {
        openUserInCity("hf", "Haifa", true);

        mvc.perform(get("/api/users").param("cityCode", "2147483647"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.total").value(0));
    }

    /*
     * size=1 with two matches: the page is full, so the count query must run and
     * must filter the city too.
     */
    @Test
    void cityTotalIsCorrectWhenTheCountQueryRuns() throws Exception {
        openUserInCity("a", "Haifa", true);
        openUserInCity("b", "Haifa", true);
        openUserInCity("c", "Jerusalem", true);

        mvc.perform(get("/api/users").param("cityCode", String.valueOf(haifa())).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    void cityFilterStillHidesClosedAndPendingOwners() throws Exception {
        User visible = openUserInCity("vis", "Haifa", true);
        User closed = openUserInCity("clo", "Haifa", true);
        jdbc.update("UPDATE users SET is_open_library = FALSE WHERE id = ?", closed.getId());
        User pending = openUserInCity("pen", "Haifa", true);
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = ? WHERE id = ?",
                LocalDateTime.now(ZoneOffset.UTC), pending.getId());

        mvc.perform(get("/api/users").param("cityCode", String.valueOf(haifa())).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].username").value(visible.getUsername()))
                .andExpect(jsonPath("$.total").value(1));
    }

    // ---------- username search ----------

    private User openUserNamed(String username) {
        User u = userWithBooks("tmp", 0, 0);
        jdbc.update("UPDATE users SET username = ? WHERE id = ?", username, u.getId());
        return u;
    }

    @Test
    void usernameSearchIsASubstringMatchIgnoringCase() throws Exception {
        openUserNamed("marta");
        openUserNamed("smartie");
        openUserNamed("david");

        for (String q : new String[] { "mar", "MAR", "  Mar  " }) {
            mvc.perform(get("/api/users").param("q", q).param("size", "50"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[*].username").value(
                            org.hamcrest.Matchers.containsInAnyOrder("marta", "smartie")))
                    .andExpect(jsonPath("$.total").value(2));
        }
    }

    @Test
    void usernameSearchTreatsWildcardsAsPlainCharacters() throws Exception {
        openUserNamed("a_b");
        openUserNamed("axb");
        openUserNamed("plain");

        mvc.perform(get("/api/users").param("q", "a_b").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].username").value(org.hamcrest.Matchers.contains("a_b")));
        mvc.perform(get("/api/users").param("q", "%%").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void usernameSearchLengthRules() throws Exception {
        openUserNamed("marta");

        mvc.perform(get("/api/users").param("q", "m")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/users").param("q", "x".repeat(51))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/users").param("q", "x".repeat(50))).andExpect(status().isOk());
        mvc.perform(get("/api/users").param("q", "   "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.username=='marta')]").isNotEmpty());
    }

    @Test
    void usernameSearchNeverFindsClosedPendingOrTheCaller() throws Exception {
        openUserNamed("zed_visible");
        User closed = openUserNamed("zed_closed");
        jdbc.update("UPDATE users SET is_open_library = FALSE WHERE id = ?", closed.getId());
        User pending = openUserNamed("zed_pending");
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = ? WHERE id = ?",
                LocalDateTime.now(ZoneOffset.UTC), pending.getId());
        User me = openUserNamed("zed_me");
        currentUser.set(me.getId());

        mvc.perform(get("/api/users").param("q", "zed").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].username").value("zed_visible"))
                .andExpect(jsonPath("$.total").value(1));
    }

    /*
     * size=1 with two matches: the count query must run and must filter the pattern
     * too.
     */
    @Test
    void usernameSearchTotalIsCorrectWhenTheCountQueryRuns() throws Exception {
        openUserNamed("mia");
        openUserNamed("miles");
        openUserNamed("other");

        mvc.perform(get("/api/users").param("q", "mi").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    void usernameSearchAndCityCombine() throws Exception {
        User both = openUserNamed("rina");
        Location loc = locationRepository.save(new Location(both, findCityByNameEn("Haifa"), null, null, null));
        jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", loc.getId(), both.getId());
        openUserNamed("rita"); // name matches, no city
        User cityOnly = openUserInCity("hf", "Haifa", true); // city matches, name does not

        mvc.perform(get("/api/users").param("q", "ri").param("cityCode", String.valueOf(haifa())).param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].username").value(org.hamcrest.Matchers.contains("rina")))
                .andExpect(jsonPath("$.items[?(@.username=='" + cityOnly.getUsername() + "')]").isEmpty())
                .andExpect(jsonPath("$.total").value(1));
    }
}