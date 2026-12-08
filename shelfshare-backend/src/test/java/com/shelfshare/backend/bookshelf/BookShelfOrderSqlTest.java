package com.shelfshare.backend.bookshelf;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.logging.LogLevel;
import org.springframework.boot.logging.LoggingSystem;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

/*
 * Reads the SQL from the console, so this test switches the SQL logger on itself.
 * The setting is not in application.properties on purpose: bind logging must not leak into other profiles.
 */
@ExtendWith(OutputCaptureExtension.class)
class BookShelfOrderSqlTest extends AbstractIntegrationTest {

    private static final String SQL_LOGGER = "org.hibernate.SQL";

    private final LoggingSystem loggingSystem = LoggingSystem.get(getClass().getClassLoader());

    @BeforeEach
    void enableSqlLog() {
        loggingSystem.setLogLevel(SQL_LOGGER, LogLevel.DEBUG);
    }

    @AfterEach
    void restoreSqlLog() {
        loggingSystem.setLogLevel(SQL_LOGGER, null);
    }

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