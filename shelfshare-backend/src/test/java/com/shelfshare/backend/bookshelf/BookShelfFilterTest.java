package com.shelfshare.backend.bookshelf;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class BookShelfFilterTest extends AbstractIntegrationTest {

    private User owner;
    private Shelf shelf;
    private String url;

    @BeforeEach
    void createOwnerAndShelf() {
        owner = createUser("f");
        shelf = createShelf(owner, "Filtered");
        url = "/api/shelves/" + shelf.getId() + "/books";
        currentUser.set(owner.getId());
    }

    @Test
    void statusFilterReturnsOnlyThatStatus() throws Exception {
        addBook("A", "Author", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("B", "Author", BookStatus.FOR_SALE, Genre.FANTASY);
        addBook("C", "Author", BookStatus.GIVEAWAY, Genre.FANTASY);

        String body = body(get(url + "?status=FOR_SALE"));

        assertThat(titles(body)).containsExactly("B");
        assertThat(total(body)).isEqualTo(1L);
    }

    @Test
    void genreFilterKeepsAllGenresOfEachMatchingBook() throws Exception {
        addBook("A", "Author", BookStatus.DISPLAY, Genre.HORROR);
        addBook("B", "Author", BookStatus.DISPLAY, Genre.HORROR, Genre.FANTASY);
        addBook("C", "Author", BookStatus.DISPLAY, Genre.FANTASY);

        String body = body(get(url + "?genre=HORROR"));

        assertThat(titles(body)).containsExactly("A", "B");
        List<String> genresOfB = JsonPath.read(body, "$.items[1].genres");
        assertThat(genresOfB).containsExactly("FANTASY", "HORROR");
        assertThat(total(body)).isEqualTo(2L);
    }

    @Test
    void searchMatchesTitleOrAuthorIgnoringCase() throws Exception {
        addBook("Dune", "Herbert", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("Dubliners", "Joyce", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("Emma", "Austen", BookStatus.DISPLAY, Genre.FANTASY);

        assertThat(titles(body(get(url + "?q=DU")))).containsExactly("Dubliners", "Dune");
        assertThat(titles(body(get(url + "?q=austen")))).containsExactly("Emma");
        assertThat(titles(body(get(url + "?q=nothing-matches")))).isEmpty();
    }

    @Test
    void searchTreatsPercentAndUnderscoreAsPlainCharacters() throws Exception {
        addBook("ab_cd", "Author", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("abXcd", "Author", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("100% Cotton", "Author", BookStatus.DISPLAY, Genre.FANTASY);

        assertThat(titles(body(getWithSearch("b_c")))).containsExactly("ab_cd");
        assertThat(titles(body(getWithSearch("0%")))).containsExactly("100% Cotton");
        assertThat(titles(body(getWithSearch("%%")))).isEmpty();
    }

    @Test
    void tooShortOrTooLongSearchGives400AndBlankMeansNoSearch() throws Exception {
        addBook("A", "Author", BookStatus.DISPLAY, Genre.FANTASY);

        assertThat(getWithSearch("a").getResponse().getStatus()).isEqualTo(400);
        assertThat(getWithSearch("x".repeat(51)).getResponse().getStatus()).isEqualTo(400);
        MvcResult blank = getWithSearch("   ");
        assertThat(blank.getResponse().getStatus()).isEqualTo(200);
        assertThat(titles(body(blank))).containsExactly("A");
        assertThat(getWithSearch("x".repeat(50)).getResponse().getStatus()).isEqualTo(200);
    }

    /* Sends q as a real request parameter: nothing is URL-encoded a second time. */
    private MvcResult getWithSearch(String q) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(url).param("q", q)).andReturn();
    }

    @Test
    void directionReversesTheOrderAndAnUnknownDirectionGives400() throws Exception {
        addBook("A", "Author", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("B", "Author", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("C", "Author", BookStatus.DISPLAY, Genre.FANTASY);

        assertThat(titles(body(get(url + "?sort=TITLE")))).containsExactly("A", "B", "C");
        assertThat(titles(body(get(url + "?sort=TITLE&direction=ASC")))).containsExactly("A", "B", "C");
        assertThat(titles(body(get(url + "?sort=TITLE&direction=DESC")))).containsExactly("C", "B", "A");
        assertThat(get(url + "?direction=up").getResponse().getStatus()).isEqualTo(400);
        assertThat(get(url + "?direction=desc").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void unknownStatusOrGenreGives400() throws Exception {
        addBook("A", "Author", BookStatus.DISPLAY, Genre.FANTASY);

        assertThat(get(url + "?status=SOLD").getResponse().getStatus()).isEqualTo(400);
        assertThat(get(url + "?genre=NOT_A_GENRE").getResponse().getStatus()).isEqualTo(400);
        assertThat(get(url + "?status=free").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void totalsAndPagesFollowTheFilter() throws Exception {
        for (int i = 0; i < 5; i++) {
            addBook("Sale " + i, "Author", BookStatus.FOR_SALE, Genre.FANTASY);
        }
        addBook("Show 1", "Author", BookStatus.DISPLAY, Genre.FANTASY);
        addBook("Show 2", "Author", BookStatus.DISPLAY, Genre.FANTASY);

        String body = body(get(url + "?status=FOR_SALE&page=2&size=2"));

        assertThat(titles(body)).containsExactly("Sale 4");
        assertThat(total(body)).isEqualTo(5L);
        assertThat((Integer) JsonPath.read(body, "$.totalPages")).isEqualTo(3);
    }

    @Test
    void filtersCombine() throws Exception {
        addBook("Dune", "Herbert", BookStatus.FOR_SALE, Genre.SCIENCE_FICTION);
        addBook("Dune Messiah", "Herbert", BookStatus.DISPLAY, Genre.SCIENCE_FICTION);
        addBook("Dubliners", "Joyce", BookStatus.FOR_SALE, Genre.CLASSIC);

        String body = body(get(url + "?q=du&status=FOR_SALE&genre=SCIENCE_FICTION"));

        assertThat(titles(body)).containsExactly("Dune");
    }

        /* Documents real behavior: precomposed accents are ignored, Hebrew niqqud breaks a LIKE match. */
    @Test
    void searchIgnoresLatinAccentsButNotHebrewNiqqud() throws Exception {
        String pointed = "\u05E9\u05B8\u05DC\u05D5\u05B9\u05DD";
        String plain = "\u05E9\u05DC\u05D5\u05DD";
        addBook("Caf\u00e9 Society", "Author", BookStatus.DISPLAY, Genre.FANTASY);
        addBook(pointed, "Author", BookStatus.DISPLAY, Genre.FANTASY);

        assertThat(titles(body(getWithSearch("cafe")))).containsExactly("Caf\u00e9 Society");
        assertThat(titles(body(getWithSearch(plain)))).isEmpty();
        assertThat(titles(body(getWithSearch(pointed)))).containsExactly(pointed);
    }

    // ---------- helpers ----------

    private Book addBook(String title, String author, BookStatus status, Genre... genres) {
        BigDecimal price = status == BookStatus.FOR_SALE ? new BigDecimal("10.00") : null;
        Book book = bookRepository.save(new Book(owner, title, author, "Description",
                Set.of(genres), BookCondition.GOOD, status, price));
        bookShelfRepository.save(new BookShelf(book, shelf));
        return book;
    }

    private MvcResult get(String path) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(path)).andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    private static List<String> titles(String body) {
        return JsonPath.read(body, "$.items[*].title");
    }

    private static long total(String body) {
        return ((Number) JsonPath.read(body, "$.total")).longValue();
    }
}