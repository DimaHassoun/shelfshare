package com.shelfshare.backend.book;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class BookGenresApiTest extends AbstractIntegrationTest {

    private User owner;
    private Shelf shelf;

    @BeforeEach
    void createOwnerAndShelf() {
        owner = createUser("g");
        shelf = createShelf(owner, "Genres");
        currentUser.set(owner.getId());
    }

    @Test
    void postThenBothReadPathsReturnGenresInEnumOrder() throws Exception {
        MvcResult created = post("[\"CLASSIC\",\"ADVENTURE\"]");
        assertThat(created.getResponse().getStatus()).isEqualTo(201);
        String id = JsonPath.read(body(created), "$.id");

        List<String> fromPost = JsonPath.read(body(created), "$.genres");
        assertThat(fromPost).containsExactly("CLASSIC", "ADVENTURE");

        MvcResult single = get("/api/books/" + id);
        assertThat(single.getResponse().getStatus()).isEqualTo(200);
        List<String> fromGet = JsonPath.read(body(single), "$.genres");
        assertThat(fromGet).containsExactly("CLASSIC", "ADVENTURE");

        MvcResult list = get("/api/shelves/" + shelf.getId() + "/books");
        List<String> fromList = JsonPath.read(body(list), "$.items[0].genres");
        assertThat(fromList).containsExactly("CLASSIC", "ADVENTURE");
    }

    @Test
    void putReplacesTheGenreRows() throws Exception {
        Book book = createBookOn(owner, shelf, "Old"); // FANTASY

        MvcResult result = put(book.getId(), "[\"POETRY\",\"ADVENTURE\"]");

        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(genreRows(book.getId())).containsExactly("ADVENTURE", "POETRY");
    }

    @Test
    void sixZeroNullAndUnknownGenresGive400AndWriteNothing() throws Exception {
        String sixGenres = "[\"FICTION\",\"MYSTERY\",\"FANTASY\",\"HISTORY\",\"ROMANCE\",\"HORROR\"]";
        String[] bad = { sixGenres, "[]", "null", "[\"NOT_A_GENRE\"]" };

        for (String genres : bad) {
            assertThat(post(genres).getResponse().getStatus()).as("POST " + genres).isEqualTo(400);
        }
        assertThat(count("SELECT COUNT(*) FROM books WHERE owner_id = ?", owner.getId())).isZero();

        Book book = createBookOn(owner, shelf, "Keep");
        for (String genres : bad) {
            assertThat(put(book.getId(), genres).getResponse().getStatus()).as("PUT " + genres).isEqualTo(400);
        }
        assertThat(genreRows(book.getId())).containsExactly("FANTASY");
    }

    @Test
    void duplicateGenreInJsonIsAcceptedAndCollapsed() throws Exception {
        MvcResult created = post("[\"FANTASY\",\"FANTASY\"]");

        assertThat(created.getResponse().getStatus()).isEqualTo(201);
        List<String> genres = JsonPath.read(body(created), "$.genres");
        assertThat(genres).containsExactly("FANTASY");
    }

    // ---------- helpers ----------

    private static String bookJson(String genresJson) {
        return """
                {"title":"T","author":"A","description":"D",
                 "genres":%s,"condition":"GOOD","status":"DISPLAY","price":null}
                """.formatted(genresJson);
    }

    private MvcResult post(String genresJson) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.post("/api/shelves/{s}/books", shelf.getId())
                .contentType(MediaType.APPLICATION_JSON).content(bookJson(genresJson))).andReturn();
    }

    private MvcResult put(String bookId, String genresJson) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put("/api/books/{id}", bookId)
                .contentType(MediaType.APPLICATION_JSON).content(bookJson(genresJson))).andReturn();
    }

    private MvcResult get(String path) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(path)).andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    private List<String> genreRows(String bookId) {
        return jdbc.queryForList(
                "SELECT genre FROM book_genres WHERE book_id = ? ORDER BY genre", String.class, bookId);
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }
}