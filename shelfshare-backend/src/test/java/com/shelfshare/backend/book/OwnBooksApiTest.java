package com.shelfshare.backend.book;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class OwnBooksApiTest extends AbstractIntegrationTest {

    private User owner;
    private Shelf shelf;

    @BeforeEach
    void createCallerAndBooks() {
        owner = createUser("mine");
        shelf = createShelf(owner, "Own shelf");
        currentUser.set(owner.getId());
    }

    @Test
    void returnsOnlyOwnBooksAndSupportsPaging() throws Exception {
        createBookOn(owner, shelf, "Alpha");
        createBookOn(owner, shelf, "Beta");

        User other = createUser("other");
        Shelf otherShelf = createShelf(other, "Other shelf");
        createBookOn(other, otherShelf, "Gamma");

        mvc.perform(get("/api/books/mine").param("size", "1").param("sort", "TITLE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items.length()").value(1));
    }

    @Test
    void supportsSearchStatusAndEmptyResults() throws Exception {
        Book fantasy = bookRepository.save(new Book(owner, "Blue Book", "Author", "Description",
                Set.of(Genre.FANTASY), BookCondition.GOOD, BookStatus.DISPLAY, null));
        bookShelfRepository.save(new com.shelfshare.backend.bookshelf.BookShelf(fantasy, shelf));

        mvc.perform(get("/api/books/mine")
                .param("q", "blue")
                .param("genre", "FANTASY")
                .param("status", "DISPLAY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].title").value("Blue Book"));

        mvc.perform(get("/api/books/mine").param("q", "missing"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.total").value(0));
    }
}
