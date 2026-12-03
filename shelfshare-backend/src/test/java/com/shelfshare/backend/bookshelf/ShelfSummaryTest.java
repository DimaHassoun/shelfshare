package com.shelfshare.backend.bookshelf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Set;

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

    @Autowired ShelfRepository shelfRepository;
    @Autowired BookShelfRepository bookShelfRepository;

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
        link(b1, a); link(b2, a);
        link(b1, c);                       // b1 is on two shelves: counted on each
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
    void sameNameShelvesPageWithoutOverlap() throws Exception {
        User me = createUser("tie");
        for (int i = 0; i < 5; i++) shelf(me, "Same");
        currentUser.set(me.getId());

        var ids = new java.util.HashSet<String>();
        for (int p = 0; p < 3; p++) {
            String body = mvc.perform(get("/api/shelves").param("size", "2").param("page", "" + p))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            var m = java.util.regex.Pattern.compile("\"id\":\"([0-9a-f-]{36})\"").matcher(body);
            while (m.find()) ids.add(m.group(1));
        }
        org.junit.jupiter.api.Assertions.assertEquals(5, ids.size());
    }
}