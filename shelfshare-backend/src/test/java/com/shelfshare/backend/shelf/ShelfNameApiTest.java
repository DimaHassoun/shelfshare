package com.shelfshare.backend.shelf;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class ShelfNameApiTest extends AbstractIntegrationTest {

    private final ExecutorService executor = Executors.newFixedThreadPool(2);

    @AfterEach
    void stopExecutor() {
        executor.shutdownNow();
    }

    @FunctionalInterface
    private interface Call {
        MvcResult run() throws Exception;
    }

    @Test
    void sameNameInAnotherCaseGives409WithCodeAndNoEcho() throws Exception {
        User owner = createUser("n");
        currentUser.set(owner.getId());

        assertThat(post("Mystery").getResponse().getStatus()).isEqualTo(201);
        MvcResult second = post("mystery");

        assertThat(second.getResponse().getStatus()).isEqualTo(409);
        String code = JsonPath.read(body(second), "$.code");
        assertThat(code).isEqualTo(ErrorCodes.SHELF_NAME_TAKEN);
        assertThat(body(second).toLowerCase()).doesNotContain("mystery");
        assertThat(count("SELECT COUNT(*) FROM shelves WHERE owner_id = ?", owner.getId())).isEqualTo(1);
    }

    @Test
    void sameNameForTwoDifferentOwnersSucceeds() throws Exception {
        User a = createUser("a");
        User b = createUser("b");

        currentUser.set(a.getId());
        assertThat(post("Mystery").getResponse().getStatus()).isEqualTo(201);
        currentUser.set(b.getId());
        assertThat(post("Mystery").getResponse().getStatus()).isEqualTo(201);
    }

    @Test
    void renameToOwnNewCapitalizationSucceedsButRenameToAnotherShelfNameFails() throws Exception {
        User owner = createUser("r");
        currentUser.set(owner.getId());
        String id = JsonPath.read(body(post("mystery")), "$.id");
        post("Other");

        MvcResult sameShelf = put(id, "Mystery");
        assertThat(sameShelf.getResponse().getStatus()).isEqualTo(200);
        assertThat(jdbc.queryForObject("SELECT name FROM shelves WHERE id = ?", String.class, id))
                .isEqualTo("Mystery");

        MvcResult clash = put(id, "OTHER");
        assertThat(clash.getResponse().getStatus()).isEqualTo(409);
        String code = JsonPath.read(body(clash), "$.code");
        assertThat(code).isEqualTo(ErrorCodes.SHELF_NAME_TAKEN);
        assertThat(jdbc.queryForObject("SELECT name FROM shelves WHERE id = ?", String.class, id))
                .isEqualTo("Mystery");
    }

    @Test
    void nameIsStrippedBeforeTheCheck() throws Exception {
        User owner = createUser("s");
        currentUser.set(owner.getId());

        MvcResult first = post("  Padded  ");
        assertThat(first.getResponse().getStatus()).isEqualTo(201);
        String id = JsonPath.read(body(first), "$.id");
        assertThat(jdbc.queryForObject("SELECT name FROM shelves WHERE id = ?", String.class, id))
                .isEqualTo("Padded");
        assertThat(post("Padded").getResponse().getStatus()).isEqualTo(409);
    }

    @Test
    void deletingANonEmptyShelfGives409WithItsOwnCode() throws Exception {
        User owner = createUser("d");
        Shelf shelf = createShelf(owner, "Full");
        createBookOn(owner, shelf, "Title");
        currentUser.set(owner.getId());

        MvcResult result = mvc.perform(MockMvcRequestBuilders.delete("/api/shelves/{id}", shelf.getId()))
                .andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(409);
        String code = JsonPath.read(body(result), "$.code");
        assertThat(code).isEqualTo(ErrorCodes.SHELF_NOT_EMPTY);
    }

    /* Two creates of the same new name at once: one 201, one 409, one row. */
    @RepeatedTest(20)
    void twoCreatesOfTheSameNewNameGiveOne201AndOne409() throws Exception {
        User owner = createUser("race");

        List<Integer> statuses = race(owner, () -> post("Same"), () -> post("same"));

        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        assertThat(count("SELECT COUNT(*) FROM shelves WHERE owner_id = ?", owner.getId())).isEqualTo(1);
    }

    // ---------- helpers ----------

    private MvcResult post(String name) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.post("/api/shelves")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\"}")).andReturn();
    }

    private MvcResult put(String id, String name) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put("/api/shelves/{id}", id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\"}")).andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }

    /* Two threads, both acting as the owner, released together by a barrier. Result order = argument order. */
    private List<Integer> race(User user, Call first, Call second) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        Future<Integer> f1 = executor.submit(() -> asUser(user, () -> {
            start.await(10, SECONDS);
            return first.run().getResponse().getStatus();
        }));
        Future<Integer> f2 = executor.submit(() -> asUser(user, () -> {
            start.await(10, SECONDS);
            return second.run().getResponse().getStatus();
        }));
        return List.of(f1.get(30, SECONDS), f2.get(30, SECONDS));
    }

    private <T> T asUser(User user, Callable<T> call) throws Exception {
        currentUser.set(user.getId());
        try {
            return call.call();
        } finally {
            currentUser.clear();
        }
    }
}