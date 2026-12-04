package com.shelfshare.backend.bookshelf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Set;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.shelf.ShelfRepository;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class ShelfSummaryTest extends AbstractIntegrationTest {

    @Autowired
    ShelfRepository shelfRepository;
    @Autowired
    BookShelfRepository bookShelfRepository;
    @Autowired
    EntityManagerFactory entityManagerFactory;

    private Shelf shelf(User owner, String name) {
        return shelfRepository.save(new Shelf(name, owner));
    }

    private Book book(User owner) {
        return bookRepository.save(new Book(owner, "T", "A", "D", Set.of(Genre.FANTASY),
                BookCondition.GOOD, BookStatus.DISPLAY, null));
    }

    private void link(Book b, Shelf s) {
        bookShelfRepository.saveAndFlush(new BookShelf(b, s));
    }

    @Test
    void emptyShelfAppearsWithZero_countsAreExact_otherOwnersIgnored() throws Exception {
        User me = createUser("sum");
        User other = createUser("oth");
        Shelf a = shelf(me, "A two");
        Shelf b = shelf(me, "B empty");
        Shelf c = shelf(me, "C one");
        Book b1 = book(me), b2 = book(me);
        link(b1, a);
        link(b2, a);
        link(b1, c); // b1 is on two shelves: counted on each
        Shelf foreign = shelf(other, "Z foreign");
        link(book(other), foreign);

        currentUser.set(me.getId());
        mvc.perform(get("/api/shelves"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.items.length()").value(3))
                .andExpect(jsonPath("$.items[0].name").value("A two"))
                .andExpect(jsonPath("$.items[0].bookCount").value(2))
                .andExpect(jsonPath("$.items[1].name").value("B empty"))
                .andExpect(jsonPath("$.items[1].bookCount").value(0))
                .andExpect(jsonPath("$.items[2].name").value("C one"))
                .andExpect(jsonPath("$.items[2].bookCount").value(1))
                .andExpect(jsonPath("$.items[?(@.name=='Z foreign')]").isEmpty());
    }

    @Test
    void fiveShelvesPageWithoutOverlap() throws Exception {
        User me = createUser("tie");
        for (int i = 0; i < 5; i++)
            shelf(me, "Same " + i);
        currentUser.set(me.getId());

        var ids = new java.util.HashSet<String>();
        for (int p = 0; p < 3; p++) {
            String body = mvc.perform(get("/api/shelves").param("size", "2").param("page", "" + p))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            var m = java.util.regex.Pattern.compile("\"id\":\"([0-9a-f-]{36})\"").matcher(body);
            while (m.find())
                ids.add(m.group(1));
        }
        org.junit.jupiter.api.Assertions.assertEquals(5, ids.size());
    }

    @Test
    void statementCountForThreeAndThirtyShelves() throws Exception {
        SessionFactory sessionFactory = entityManagerFactory.unwrap(SessionFactory.class);

        Statistics statistics = sessionFactory.getStatistics();
        statistics.setStatisticsEnabled(true);

        // Experiment 1: three shelves
        User threeUser = createUser("three");

        for (int i = 0; i < 3; i++) {
            shelf(threeUser, "Shelf " + i);
        }

        currentUser.set(threeUser.getId());

        statistics.clear();

        mvc.perform(get("/api/shelves").param("size", "12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3));

        long threeStatements = statistics.getPrepareStatementCount();

        // Experiment 2: thirty shelves
        User thirtyUser = createUser("thirty");

        for (int i = 0; i < 30; i++) {
            shelf(thirtyUser, "Shelf " + i);
        }

        currentUser.set(thirtyUser.getId());

        statistics.clear();

        mvc.perform(get("/api/shelves").param("size", "12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(30));

        long thirtyStatements = statistics.getPrepareStatementCount();

        org.junit.jupiter.api.Assertions.assertEquals(
                1, threeStatements,
                "A page with fewer shelves than its size should execute only one SQL statement");

        org.junit.jupiter.api.Assertions.assertEquals(
                2, thirtyStatements,
                "A full page should execute one additional count query");
    }

    @Test
    void bookCountUpdatesAfterBookIsAddedToEmptyShelf() throws Exception {
        User me = createUser("mutation");
        Shelf empty = shelf(me, "Empty shelf");

        currentUser.set(me.getId());

        // Initially, the shelf has no books.
        mvc.perform(get("/api/shelves"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].bookCount").value(0));

        // Add a book to the shelf.
        Book newBook = book(me);
        link(newBook, empty);

        // The next request should return the updated count.
        mvc.perform(get("/api/shelves"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].bookCount").value(1));
    }
}