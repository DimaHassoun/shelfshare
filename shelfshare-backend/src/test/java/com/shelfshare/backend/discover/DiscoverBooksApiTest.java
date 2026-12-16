package com.shelfshare.backend.discover;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.bookshelf.BookShelf;
import com.shelfshare.backend.location.Location;
import com.shelfshare.backend.location.LocationRepository;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;
import org.springframework.test.context.TestPropertySource;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;

@TestPropertySource(properties = "spring.jpa.properties.hibernate.generate_statistics=true")

/*
 * GET /api/books: books of OTHER users in open, ACTIVE libraries. Every test
 * creates its own data.
 */
class DiscoverBooksApiTest extends AbstractIntegrationTest {

    @Autowired
    private LocationRepository locationRepository;

    private User viewer;

    @BeforeEach
    void createViewer() {
        viewer = createUser("viewer");
        currentUser.set(viewer.getId());
    }

    // ---------- helpers ----------

    private User openOwner(String prefix) {
        User u = createUser(prefix);
        jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", u.getId());
        return u;
    }

    /*
     * A unique marker in every title keeps each test independent of other tests'
     * rows in the shared database.
     */
    private static String tag() {
        return "t" + newId().substring(0, 8);
    }

    private Book addBook(User owner, String title, BookStatus status, Genre... genres) {
        Shelf shelf = createShelf(owner, "S " + newId().substring(0, 6));
        BigDecimal price = status == BookStatus.FOR_SALE ? new BigDecimal("10.00") : null;
        Book book = bookRepository.save(new Book(owner, title, "Author", "Description",
                Set.of(genres), BookCondition.GOOD, status, price));
        bookShelfRepository.save(new BookShelf(book, shelf));
        return book;
    }

    private void setCreatedAt(Book book, LocalDateTime utc) {
        jdbc.update("UPDATE books SET created_at = ? WHERE id = ?", utc, book.getId());
    }

    private String body(String tag, String... extraParams) throws Exception {
        var request = get("/api/books").param("q", tag).param("size", "50");
        for (int i = 0; i < extraParams.length; i += 2) {
            request = request.param(extraParams[i], extraParams[i + 1]);
        }
        MvcResult result = mvc.perform(request).andReturn();
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        return result.getResponse().getContentAsString();
    }

    private static List<String> titles(String body) {
        return JsonPath.read(body, "$.items[*].title");
    }

    // ---------- scope ----------

    @Test
    void showsBooksOfOtherOpenOwnersButNotTheCallersOwn() throws Exception {
        String tag = tag();
        User other = openOwner("other");
        addBook(other, tag + " theirs", BookStatus.GIVEAWAY, Genre.FANTASY);
        User me = openOwner("me");
        addBook(me, tag + " mine", BookStatus.GIVEAWAY, Genre.FANTASY);
        currentUser.set(me.getId());

        assertThat(titles(body(tag))).containsExactly(tag + " theirs");
    }

    @Test
    void closedLibraryAndPendingDeletionBooksAreHiddenAndTotalMatches() throws Exception {
        String tag = tag();
        addBook(openOwner("open"), tag + " open", BookStatus.GIVEAWAY, Genre.FANTASY);
        User closed = createUser("closed"); // closed by default
        addBook(closed, tag + " closed", BookStatus.GIVEAWAY, Genre.FANTASY);
        User pending = openOwner("pending");
        addBook(pending, tag + " pending", BookStatus.GIVEAWAY, Genre.FANTASY);
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = ? WHERE id = ?",
                LocalDateTime.now(ZoneOffset.UTC), pending.getId());

        // size=1 and one visible book: the count query must filter the owner too.
        mvc.perform(get("/api/books").param("q", tag).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].title").value(tag + " open"))
                .andExpect(jsonPath("$.total").value(1));
    }

    @Test
    void closedOwnerBooksCountedWhenPageIsFull() throws Exception {
        String tag = tag();
        addBook(openOwner("o1"), tag + " a", BookStatus.GIVEAWAY, Genre.FANTASY);
        addBook(openOwner("o2"), tag + " b", BookStatus.GIVEAWAY, Genre.FANTASY);
        addBook(createUser("closed"), tag + " c", BookStatus.GIVEAWAY, Genre.FANTASY);

        mvc.perform(get("/api/books").param("q", tag).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    // ---------- order ----------

    @Test
    void defaultOrderIsNewestFirst() throws Exception {
        String tag = tag();
        User owner = openOwner("o");
        Book oldest = addBook(owner, tag + " oldest", BookStatus.GIVEAWAY, Genre.FANTASY);
        Book middle = addBook(owner, tag + " middle", BookStatus.GIVEAWAY, Genre.FANTASY);
        Book newest = addBook(owner, tag + " newest", BookStatus.GIVEAWAY, Genre.FANTASY);
        LocalDateTime base = LocalDateTime.of(2026, 1, 1, 10, 0);
        setCreatedAt(oldest, base);
        setCreatedAt(middle, base.plusDays(1));
        setCreatedAt(newest, base.plusDays(2));

        assertThat(titles(body(tag))).containsExactly(tag + " newest", tag + " middle", tag + " oldest");
        assertThat(titles(body(tag, "direction", "ASC")))
                .containsExactly(tag + " oldest", tag + " middle", tag + " newest");
    }

    @Test
    void equalCreationTimesAreOrderedByIdSoPagesNeverRepeatOrSkip() throws Exception {
        String tag = tag();
        User owner = openOwner("o");
        List<Book> books = List.of(
                addBook(owner, tag + " 1", BookStatus.GIVEAWAY, Genre.FANTASY),
                addBook(owner, tag + " 2", BookStatus.GIVEAWAY, Genre.FANTASY),
                addBook(owner, tag + " 3", BookStatus.GIVEAWAY, Genre.FANTASY),
                addBook(owner, tag + " 4", BookStatus.GIVEAWAY, Genre.FANTASY),
                addBook(owner, tag + " 5", BookStatus.GIVEAWAY, Genre.FANTASY));
        LocalDateTime same = LocalDateTime.of(2026, 1, 1, 10, 0);
        books.forEach(b -> setCreatedAt(b, same));

        List<String> seen = new java.util.ArrayList<>();
        for (int p = 0; p < 3; p++) {
            String page = mvc.perform(get("/api/books").param("q", tag).param("size", "2").param("page", "" + p))
                    .andReturn().getResponse().getContentAsString();
            seen.addAll(JsonPath.<List<String>>read(page, "$.items[*].id"));
        }
        assertThat(seen).hasSize(5).doesNotHaveDuplicates();
        assertThat(seen).isSortedAccordingTo(java.util.Comparator.reverseOrder()); // created_at equal: id DESC
    }

    // ---------- filters ----------

    @Test
    void statusAndGenreFiltersKeepAllGenresOfAMatchingBook() throws Exception {
        String tag = tag();
        User owner = openOwner("o");
        addBook(owner, tag + " sale", BookStatus.FOR_SALE, Genre.HORROR, Genre.FANTASY);
        addBook(owner, tag + " free", BookStatus.GIVEAWAY, Genre.FANTASY);
        addBook(owner, tag + " show", BookStatus.DISPLAY, Genre.FANTASY);

        assertThat(titles(body(tag, "status", "FOR_SALE"))).containsExactly(tag + " sale");

        String horror = body(tag, "genre", "HORROR");
        assertThat(titles(horror)).containsExactly(tag + " sale");
        List<String> genres = JsonPath.read(horror, "$.items[0].genres");
        assertThat(genres).containsExactly("FANTASY", "HORROR"); // enum order, both genres present
    }

    @Test
    void searchMatchesTitleOrAuthorAndTreatsWildcardsAsPlainCharacters() throws Exception {
        String tag = tag();
        User owner = openOwner("o");
        addBook(owner, tag + " ab_cd", BookStatus.GIVEAWAY, Genre.FANTASY);
        addBook(owner, tag + " abXcd", BookStatus.GIVEAWAY, Genre.FANTASY);

        assertThat(titles(body(tag + " ab_c"))).containsExactly(tag + " ab_cd");
        assertThat(titles(body("%%"))).isEmpty();
    }

    @Test
    void invalidParametersGive400() throws Exception {
        mvc.perform(get("/api/books").param("q", "a")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("q", "x".repeat(51))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("sort", "PASSWORD")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("status", "SOLD")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("genre", "NOT_A_GENRE")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("direction", "SIDEWAYS")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("size", "51")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("page", "-1")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/books").param("cityCode", "abc")).andExpect(status().isBadRequest());
    }

    // ---------- city filter ----------

    @Test
    void cityFilterUsesOnlyTheOwnersFeaturedLocation() throws Exception {
        String tag = tag();
        int haifa = findCityByNameEn("Haifa").getCode();

        User featured = openOwner("feat");
        Location loc = locationRepository
                .save(new Location(featured, findCityByNameEn("Haifa"), "SecretStreet", "7", "3"));
        jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", loc.getId(), featured.getId());
        addBook(featured, tag + " featured", BookStatus.GIVEAWAY, Genre.FANTASY);

        User notFeatured = openOwner("priv");
        locationRepository.save(new Location(notFeatured, findCityByNameEn("Haifa"), null, null, null));
        addBook(notFeatured, tag + " private", BookStatus.GIVEAWAY, Genre.FANTASY);

        User noLocation = openOwner("none");
        addBook(noLocation, tag + " none", BookStatus.GIVEAWAY, Genre.FANTASY);

        String response = body(tag, "cityCode", String.valueOf(haifa));
        assertThat(titles(response)).containsExactly(tag + " featured");
        assertThat(response).doesNotContain("SecretStreet").doesNotContain("\"houseNum\"")
                .doesNotContain("\"apartmentNum\"");

        assertThat(titles(body(tag, "cityCode", "2147483647"))).isEmpty();
        assertThat(titles(body(tag))).hasSize(3); // no city filter: all three
    }

    // ---------- shape ----------

    @Test
    void responseHasTheBookResponseFieldsOnly() throws Exception {
        String tag = tag();
        addBook(openOwner("o"), tag + " shape", BookStatus.FOR_SALE, Genre.FANTASY);

        String response = body(tag);
        java.util.Map<String, Object> top = JsonPath.read(response, "$");
        assertThat(top.keySet()).containsExactlyInAnyOrder("items", "page", "size", "total", "totalPages");
        java.util.Map<String, Object> item = JsonPath.read(response, "$.items[0]");
        assertThat(item.keySet()).containsExactlyInAnyOrder("id", "ownerId", "ownerUsername", "title", "author",
                "description", "genres", "condition", "status", "price", "createdAt");
    }

    @Autowired
    private EntityManagerFactory emf;

    private long statementsFor(String url, String tag) throws Exception {
        var stats = emf.unwrap(SessionFactory.class).getStatistics();
        stats.clear();
        mvc.perform(get(url).param("q", tag)).andExpect(status().isOk());
        return stats.getPrepareStatementCount();
    }

    /*
     * Prediction: page of ids + count (only when the page is full) + books with
     * genres.
     * Full page: 3. Short page: 2. Empty page: 1 (no books query). Constant in the
     * number of books.
     */
    @Test
    void statementCountIsConstantWhateverTheDataSize() throws Exception {
        String tag = tag();
        User owner = openOwner("o");
        for (int i = 0; i < 3; i++)
            addBook(owner, tag + " " + i, BookStatus.GIVEAWAY, Genre.FANTASY);
        assertThat(statementsFor("/api/books?size=12", tag)).isEqualTo(2); // short page
        assertThat(statementsFor("/api/books?size=2", tag)).isEqualTo(3); // full page

        for (int i = 3; i < 15; i++)
            addBook(owner, tag + " " + i, BookStatus.GIVEAWAY, Genre.FANTASY);
        assertThat(statementsFor("/api/books?size=12", tag)).isEqualTo(3); // now a full page
        assertThat(statementsFor("/api/books?size=50", tag)).isEqualTo(2); // 15 books, 50 per page

        assertThat(statementsFor("/api/books?size=12", "nomatch" + tag)).isEqualTo(1); // empty page
    }
}