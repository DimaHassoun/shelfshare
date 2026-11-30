package com.shelfshare.backend.bookshelf;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class BookShelfPagingTest extends AbstractIntegrationTest {

    private User owner;
    private Shelf shelf;
    private String url;

    @BeforeEach
    void createOwnerAndShelf() {
        owner = createUser("p");
        shelf = createShelf(owner, "Paged");
        url = "/api/shelves/" + shelf.getId() + "/books";
        currentUser.set(owner.getId());
    }

    @Test
    void sevenEqualTitlesPagedByThreeCoverEachBookExactlyOnce() throws Exception {
        Set<String> expected = new HashSet<>();
        for (int i = 0; i < 7; i++) {
            expected.add(createBookOn(owner, shelf, "Same").getId());
        }

        List<String> seen = new ArrayList<>();
        for (int p = 0; p < 3; p++) {
            MvcResult result = get(url + "?page=" + p + "&size=3&sort=TITLE");
            assertThat(result.getResponse().getStatus()).isEqualTo(200);
            seen.addAll(ids(result));
        }

        assertThat(seen).hasSize(7).doesNotHaveDuplicates();
        assertThat(new HashSet<>(seen)).isEqualTo(expected);
    }

    @Test
    void totalsAndPageNumbersAreCorrect() throws Exception {
        for (int i = 0; i < 7; i++) {
            createBookOn(owner, shelf, "Same");
        }

        String body = body(get(url + "?page=2&size=3"));

        assertThat((Integer) JsonPath.read(body, "$.page")).isEqualTo(2);
        assertThat((Integer) JsonPath.read(body, "$.size")).isEqualTo(3);
        assertThat(((Number) JsonPath.read(body, "$.total")).longValue()).isEqualTo(7L);
        assertThat((Integer) JsonPath.read(body, "$.totalPages")).isEqualTo(3);
        assertThat(ids(body)).hasSize(1);
    }

    @Test
    void titleSortIsAscendingAndGenresAreLoaded() throws Exception {
        createBookOn(owner, shelf, "B");
        createBookOn(owner, shelf, "A");
        createBookOn(owner, shelf, "C");

        String body = body(get(url + "?sort=TITLE"));

        List<String> titles = JsonPath.read(body, "$.items[*].title");
        assertThat(titles).containsExactly("A", "B", "C");
        List<String> genres = JsonPath.read(body, "$.items[0].genres");
        assertThat(genres).containsExactly("FANTASY");
    }

    @Test
    void authorAndAddedSortsAreAccepted() throws Exception {
        createBookOn(owner, shelf, "A");
        createBookOn(owner, shelf, "B");

        assertThat(get(url + "?sort=AUTHOR").getResponse().getStatus()).isEqualTo(200);
        MvcResult added = get(url + "?sort=ADDED");
        assertThat(added.getResponse().getStatus()).isEqualTo(200);
        assertThat(ids(added)).hasSize(2);
    }

    @Test
    void unknownSortGives400() throws Exception {
        createBookOn(owner, shelf, "A");

        assertThat(get(url + "?sort=password").getResponse().getStatus()).isEqualTo(400);
        assertThat(get(url + "?sort=title").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void sizeOverTheCapGives400() throws Exception {
        createBookOn(owner, shelf, "A");

        assertThat(get(url + "?size=50").getResponse().getStatus()).isEqualTo(200);
        assertThat(get(url + "?size=51").getResponse().getStatus()).isEqualTo(400);
        assertThat(get(url + "?size=0").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void negativePageNonNumberAndDeepOffsetGive400() throws Exception {
        createBookOn(owner, shelf, "A");

        assertThat(get(url + "?page=-1").getResponse().getStatus()).isEqualTo(400);
        assertThat(get(url + "?size=abc").getResponse().getStatus()).isEqualTo(400);
        assertThat(get(url + "?page=200&size=50").getResponse().getStatus()).isEqualTo(200);
        assertThat(get(url + "?page=201&size=50").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void pageBeyondTheEndGives200WithAnEmptyList() throws Exception {
        createBookOn(owner, shelf, "A");

        MvcResult result = get(url + "?page=5&size=3");

        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(ids(result)).isEmpty();
        assertThat(((Number) JsonPath.read(body(result), "$.total")).longValue()).isEqualTo(1L);
    }

    @Test
    void emptyShelfGivesAnEmptyPage() throws Exception {
        MvcResult result = get(url);

        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(ids(result)).isEmpty();
    }

    @Test
    void responseHasNoFieldsBeyondTheDto() throws Exception {
        createBookOn(owner, shelf, "A");

        String body = body(get(url));

        Map<String, Object> top = JsonPath.read(body, "$");
        assertThat(top.keySet()).containsExactlyInAnyOrder("items", "page", "size", "total", "totalPages");
        Map<String, Object> item = JsonPath.read(body, "$.items[0]");
        assertThat(item.keySet()).containsExactlyInAnyOrder("id", "ownerId", "title", "author",
                "description", "genres", "condition", "status", "price", "createdAt");
    }

    // ---------- helpers ----------

    private MvcResult get(String path) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(path)).andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    private static List<String> ids(MvcResult result) throws Exception {
        return ids(body(result));
    }

    private static List<String> ids(String body) {
        return JsonPath.read(body, "$.items[*].id");
    }
}