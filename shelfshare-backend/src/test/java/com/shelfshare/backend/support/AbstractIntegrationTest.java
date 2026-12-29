package com.shelfshare.backend.support;

import java.util.List;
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
import com.shelfshare.backend.location.City;
import com.shelfshare.backend.location.CityRepository;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.shelf.ShelfRepository;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserRepository;
import java.util.ArrayList;
import java.util.Collections;

import org.springframework.test.web.servlet.request.RequestPostProcessor;

import jakarta.servlet.http.Cookie;

/*
 * Base for every integration test: one shared MySQL container (through
 * TestInfrastructure), a switchable caller, MockMvc, and helpers that create
 * their own random data. No @Transactional here on purpose.
 */
//Short lock timeout in the base class
@SpringBootTest(properties = {
        "spring.datasource.hikari.connection-init-sql=SET SESSION innodb_lock_wait_timeout=2",
        "app.purge.enabled=false",
        "spring.flyway.locations=classpath:db/migration,classpath:db/mysql,classpath:db/testdata" })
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
    @Autowired
    protected CityRepository cityRepository;
    @Autowired
    protected RecordingEmailSender emailSender;

    protected MockMvc mvc;

    @BeforeEach
    void buildMockMvc() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    /*
     * Every MockMvc request comes from 127.0.0.1, so each test starts with empty
     * rate-limit buckets.
     */
    @BeforeEach
    void resetRateLimits() {
        authRateLimiter.clear();
    }

    @BeforeEach
    void clearSentEmails() {
        emailSender.clear();
    }

    @AfterEach
    void forgetCaller() {
        currentUser.clear();
    }

    protected static String newId() {
        return UUID.randomUUID().toString();
    }

    /*
     * Use this instead of SecurityMockMvcRequestPostProcessors.csrf(). That helper
     * replaces the token repository inside the CsrfFilter of the cached context, so
     * later tests stop receiving the XSRF-TOKEN cookie.
     * This one does what the browser does: the same value in the cookie and the
     * header.
     */
    protected static RequestPostProcessor cookieCsrf() {
        return request -> {
            String token = newId();
            List<Cookie> cookies = new ArrayList<>();
            if (request.getCookies() != null) {
                Collections.addAll(cookies, request.getCookies());
            }
            cookies.add(new Cookie("XSRF-TOKEN", token));
            request.setCookies(cookies.toArray(Cookie[]::new));
            request.addHeader("X-XSRF-TOKEN", token);
            return request;
        };
    }

    protected City findCityByNameEn(String nameEn) {
        List<City> matches = cityRepository.findAll().stream()
                .filter(city -> city.getNameEn().equalsIgnoreCase(nameEn.trim()))
                .toList();
        if (matches.size() != 1) {
            throw new AssertionError("Expected exactly one seeded city named " + nameEn
                    + ", but found " + matches.size());
        }
        return matches.get(0);
    }

    protected City findCityByNameEnAndNameHe(String nameEn, String nameHe) {
        List<City> matches = cityRepository.findAll().stream()
                .filter(city -> city.getNameEn().equalsIgnoreCase(nameEn.trim()))
                .filter(city -> city.getNameHe().equalsIgnoreCase(nameHe.trim()))
                .toList();
        if (matches.size() != 1) {
            throw new AssertionError("Expected exactly one seeded city for (" + nameEn + ", " + nameHe
                    + "), but found " + matches.size());
        }
        return matches.get(0);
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