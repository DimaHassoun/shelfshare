package com.shelfshare.backend.bookshelf;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

@ExtendWith(OutputCaptureExtension.class)
class BookShelfOrderSqlTest extends AbstractIntegrationTest {

    @Test
    void everySortEndsWithTheIdTieBreaker(CapturedOutput out) throws Exception {
        User owner = createUser("o");
        Shelf shelf = createShelf(owner, "Order");
        createBookOn(owner, shelf, "A");
        currentUser.set(owner.getId());
        String url = "/api/shelves/" + shelf.getId() + "/books?sort=";

        for (String sort : new String[] { "TITLE", "AUTHOR", "ADDED" }) {
            mvc.perform(MockMvcRequestBuilders.get(url + sort)).andReturn();
        }

        assertThat(out.getAll())
                .contains("order by b1_0.title,b1_0.id")
                .contains("order by b1_0.author,b1_0.title,b1_0.id")
                .contains("order by b1_0.created_at desc,b1_0.id desc");
    }
}