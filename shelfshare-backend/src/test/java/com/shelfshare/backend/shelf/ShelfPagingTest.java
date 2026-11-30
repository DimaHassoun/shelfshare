package com.shelfshare.backend.shelf;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class ShelfPagingTest extends AbstractIntegrationTest {

    @Test
    void listsOnlyTheCallersShelvesPagedByNameThenId() throws Exception {
        User a = createUser("a");
        User b = createUser("b");
        Shelf a1 = createShelf(a, "A1");
        Shelf a2 = createShelf(a, "A2");
        Shelf a3 = createShelf(a, "A3");
        Shelf b1 = createShelf(b, "B1");
        currentUser.set(a.getId());

        MvcResult first = mvc.perform(MockMvcRequestBuilders.get("/api/shelves?page=0&size=2")).andReturn();
        MvcResult second = mvc.perform(MockMvcRequestBuilders.get("/api/shelves?page=1&size=2")).andReturn();

        String firstBody = first.getResponse().getContentAsString();
        String secondBody = second.getResponse().getContentAsString();
        assertThat(first.getResponse().getStatus()).isEqualTo(200);
        List<String> firstIds = JsonPath.read(firstBody, "$.items[*].id");
        List<String> secondIds = JsonPath.read(secondBody, "$.items[*].id");
        assertThat(firstIds).containsExactly(a1.getId(), a2.getId());
        assertThat(secondIds).containsExactly(a3.getId());
        assertThat(((Number) JsonPath.read(firstBody, "$.total")).longValue()).isEqualTo(3L);
        assertThat((Integer) JsonPath.read(firstBody, "$.totalPages")).isEqualTo(2);
        assertThat(firstBody + secondBody).doesNotContain(b1.getId());
    }

    @Test
    void sizeOverTheCapGives400() throws Exception {
        User a = createUser("a");
        currentUser.set(a.getId());

        MvcResult result = mvc.perform(MockMvcRequestBuilders.get("/api/shelves?size=51")).andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
    }
}