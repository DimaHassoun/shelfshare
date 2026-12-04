package com.shelfshare.backend.bookshelf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class BookShelfSearchTest extends AbstractIntegrationTest {

    private User owner;
    private Shelf shelf;

    @BeforeEach
    void setUp() {
        owner = createUser("search");
        shelf = createShelf(owner, "S");
        currentUser.set(owner.getId());
    }

    private Book add(String title, String author, BookStatus st, Genre... genres) {
        BigDecimal price = st == BookStatus.FOR_SALE ? BigDecimal.TEN : null;
        Book b = bookRepository.save(new Book(owner, title, author, "D", Set.of(genres),
                BookCondition.GOOD, st, price));
        bookShelfRepository.save(new BookShelf(b, shelf));
        return b;
    }

    private ResultActions list(String... params) throws Exception {
        var req = get("/api/shelves/{id}/books", shelf.getId()).param("size", "1");
        for (int i = 0; i < params.length; i += 2) {
            req.param(params[i], params[i + 1]);
        }
        return mvc.perform(req);
    }

    @Test
    void searchMatchesTitleOrAuthor_caseInsensitive() throws Exception {
        add("The Hobbit", "Tolkien", BookStatus.DISPLAY, Genre.FANTASY);
        add("Dune", "Frank Herbert", BookStatus.DISPLAY, Genre.SCIENCE_FICTION);

        list("q", "HOBB").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].title").value("The Hobbit"));

        list("q", "herbert").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].title").value("Dune"));
    }

    @Test
    void likeWildcardsAreLiteral() throws Exception {
        add("ab", "X", BookStatus.DISPLAY, Genre.FICTION);
        add("100%", "X", BookStatus.DISPLAY, Genre.FICTION);

        list("q", "a_").andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0));
        list("q", "0%").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].title").value("100%"));
        list("q", "%%").andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void searchLengthRules() throws Exception {
        add("Dune", "X", BookStatus.DISPLAY, Genre.FICTION);

        list("q", "a").andExpect(status().isBadRequest());
        list("q", "a".repeat(51)).andExpect(status().isBadRequest());
        list("q", "a".repeat(50)).andExpect(status().isOk());
        list("q", "   ").andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1));
    }

    @Test
    void statusFilter_andUnknownStatusGives400() throws Exception {
        add("A1", "X", BookStatus.GIVEAWAY, Genre.FICTION);
        add("A2", "X", BookStatus.FOR_SALE, Genre.FICTION);
        add("A3", "X", BookStatus.DISPLAY, Genre.FICTION);

        list("status", "GIVEAWAY").andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].title").value("A1"));
        list("status", "FOR_SALE").andExpect(jsonPath("$.total").value(1));
        list("status", "free").andExpect(status().isBadRequest());
    }

    @Test
    void genreFilterKeepsAllGenresOfTheBook() throws Exception {
        add("Multi", "X", BookStatus.DISPLAY, Genre.FANTASY, Genre.POETRY, Genre.CLASSIC);
        add("Other", "X", BookStatus.DISPLAY, Genre.HORROR);

        list("genre", "POETRY").andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].title").value("Multi"))
                .andExpect(jsonPath("$.items[0].genres.length()").value(3));
        list("genre", "NOT_A_GENRE").andExpect(status().isBadRequest());
    }

    @Test
    void filtersCombine_andTotalFollowsTheFilter() throws Exception {
        add("Magic One", "X", BookStatus.GIVEAWAY, Genre.FANTASY);
        add("Magic Two", "X", BookStatus.FOR_SALE, Genre.FANTASY);
        add("Plain", "X", BookStatus.GIVEAWAY, Genre.FANTASY);

        list("q", "magic", "status", "GIVEAWAY", "genre", "FANTASY", "size", "1")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.totalPages").value(1))
                .andExpect(jsonPath("$.items[0].title").value("Magic One"));
    }
}