package com.shelfshare.backend.support;

import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.shelfshare.backend.auth.AuthRateLimiter;
import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookRepository;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.bookshelf.BookShelf;
import com.shelfshare.backend.bookshelf.BookShelfRepository;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.shelf.ShelfRepository;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserRepository;

/*
 * Base for every integration test: one shared MySQL container (through
 * TestInfrastructure), a switchable caller, MockMvc, and helpers that create
 * their own random data. No @Transactional here on purpose.
 */
//Short lock timeout in the base class
@SpringBootTest(properties = {
        "spring.datasource.hikari.connection-init-sql=SET SESSION innodb_lock_wait_timeout=2",
        "app.purge.enabled=false" })
@Import(TestInfrastructure.class)
public abstract class AbstractIntegrationTest {

    @Autowired
    protected WebApplicationContext context;
    @Autowired
    protected SwitchableCurrentUser currentUser;
    @Autowired
    protected JdbcTemplate jdbc;
    @Autowired
    protected UserRepository userRepository;
    @Autowired
    protected ShelfRepository shelfRepository;
    @Autowired
    protected BookRepository bookRepository;
    @Autowired
    protected BookShelfRepository bookShelfRepository;
    @Autowired
    protected AuthRateLimiter authRateLimiter;

    protected MockMvc mvc;

    @BeforeEach
    void buildMockMvc() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    /* Every MockMvc request comes from 127.0.0.1, so each test starts with empty rate-limit buckets. */
    @BeforeEach
    void resetRateLimits() {
        authRateLimiter.clear();
    }

    @AfterEach
    void forgetCaller() {
        currentUser.clear();
    }

    protected static String newId() {
        return UUID.randomUUID().toString();
    }

    protected User createUser(String prefix) {
        return userRepository.save(new User(prefix + "_" + newId().substring(0, 8)));
    }

    protected Shelf createShelf(User owner, String name) {
        return shelfRepository.save(new Shelf(name, owner));
    }

    /* Creates a book and links it to the shelf (both must have the same owner). */
    protected Book createBookOn(User owner, Shelf shelf, String title) {
        Book book = bookRepository.save(new Book(owner, title, "Author", "Description",
                Set.of(Genre.FANTASY), BookCondition.GOOD, BookStatus.DISPLAY, null));
        bookShelfRepository.save(new BookShelf(book, shelf));
        return book;
    }
}