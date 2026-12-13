package com.shelfshare.backend.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.SQLException;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessException;

import com.shelfshare.backend.location.City;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.bookshelf.BookShelf;
import com.shelfshare.backend.shelf.Shelf;

class SchemaMigrationTest extends AbstractIntegrationTest {

    private static final String MYSQL_TAG = "8.4"; // keep equal to TestInfrastructure and production

    @Test
    void allMigrationsWereAppliedSuccessfully() {
        Integer total = jdbc.queryForObject(
                "SELECT COUNT(*) FROM flyway_schema_history", Integer.class);
        Integer failed = jdbc.queryForObject(
                "SELECT COUNT(*) FROM flyway_schema_history WHERE success = 0", Integer.class);

        assertThat(failed).isZero();
        assertThat(total).isGreaterThanOrEqualTo(16); // grows with new migrations
    }

    @Test
    void testsRunAgainstTheExpectedMysqlVersion() {
        String version = jdbc.queryForObject("SELECT @@version", String.class);

        assertThat(version).startsWith(MYSQL_TAG);
    }

    @Test
    void enumCheckIsCaseSensitive() {
        User owner = createUser("schema"); // own owner: no dependency on the V2 seed

        assertThatThrownBy(() -> jdbc.update(
                """
                INSERT INTO books
                    (id, owner_id, title, author, description, book_condition, status, price)
                VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
                """,
                newId(), owner.getId(), "Title", "Author", "Description", "Good", "DISPLAY"))
                .isInstanceOf(DataAccessException.class)
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));
    }

        @Test
    void emailWithoutPasswordHashIsRejected() {
        User owner = createUser("cred");

        assertThatThrownBy(() -> jdbc.update(
                "UPDATE users SET email = ? WHERE id = ?", "only.email@example.com", owner.getId()))
                .isInstanceOf(DataAccessException.class)
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));
    }

       private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }

    /*
     * Book without genres, so the test depends only on the V9 cascade for
     * book_shelf.
     */
    private Book bareBook(User owner) {
        return bookRepository.save(new Book(owner, "Title", "Author", "Description",
                Set.of(Genre.FICTION), BookCondition.GOOD, BookStatus.DISPLAY, null));
    }

    @Test
    void lockWaitTimeoutIsShortInTests() {
        Integer seconds = jdbc.queryForObject("SELECT @@session.innodb_lock_wait_timeout", Integer.class);
        assertThat(seconds).isEqualTo(2);
    }

    @Test
    void deletingABookRemovesItsLinks() {
        User owner = createUser("c");
        Shelf s1 = createShelf(owner, "S1");
        Shelf s2 = createShelf(owner, "S2");
        Book book = bareBook(owner);
        bookShelfRepository.save(new BookShelf(book, s1));
        bookShelfRepository.save(new BookShelf(book, s2));
        assertThat(count("SELECT COUNT(*) FROM book_shelf WHERE book_id = ?", book.getId())).isEqualTo(2);

        jdbc.update("DELETE FROM books WHERE id = ?", book.getId());

        assertThat(count("SELECT COUNT(*) FROM book_shelf WHERE book_id = ?", book.getId())).isZero();
        assertThat(count("SELECT COUNT(*) FROM shelves WHERE id IN (?, ?)", s1.getId(), s2.getId())).isEqualTo(2);
    }

    @Test
    void deletingAShelfThatHasLinksFailsWith1451() {
        User owner = createUser("c");
        Shelf shelf = createShelf(owner, "S1");
        Book book = bareBook(owner);
        bookShelfRepository.save(new BookShelf(book, shelf));

        assertThatThrownBy(() -> jdbc.update("DELETE FROM shelves WHERE id = ?", shelf.getId()))
                .isInstanceOf(DataIntegrityViolationException.class)
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(1451));

        assertThat(count("SELECT COUNT(*) FROM shelves WHERE id = ?", shelf.getId())).isEqualTo(1);
        assertThat(count("SELECT COUNT(*) FROM book_shelf WHERE shelf_id = ?", shelf.getId())).isEqualTo(1);
    }

    @Test
    void everyGenreConstantIsAcceptedByTheV10Check() {
        User owner = createUser("c");
        Book book = bareBook(owner);

        for (Genre genre : Genre.values()) {
            if (!genre.name().equals(Genre.FICTION.toString()))// to prevent dup error
                jdbc.update("INSERT INTO book_genres (book_id, genre) VALUES (?, ?)", book.getId(), genre.name());
        }

        assertThat(count("SELECT COUNT(*) FROM book_genres WHERE book_id = ?", book.getId()))
                .isEqualTo(Genre.values().length);
    }

    @Test
    void unknownGenreIsRejectedByTheV10Check() {
        User owner = createUser("c");
        Book book = bareBook(owner);

        assertThatThrownBy(() -> jdbc.update(
                "INSERT INTO book_genres (book_id, genre) VALUES (?, ?)", book.getId(), "NOT_A_GENRE"))
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));
    }

    @Test
    void instagramChecksRejectABadHandleAndSharingWithoutOne() {
        User owner = createUser("ig");

        assertThatThrownBy(() -> jdbc.update(
                "UPDATE users SET instagram_handle = ? WHERE id = ?", "bad/handle", owner.getId()))
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));

        assertThatThrownBy(() -> jdbc.update(
                "UPDATE users SET shares_instagram = TRUE WHERE id = ?", owner.getId()))
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));
    }

    @Test
    void streetCheckRequiresAStreetWhenNumbersArePresent() {
        User owner = createUser("street");
        City city = findCityByNameEn("Haifa");

        assertThatThrownBy(() -> jdbc.update(
                "INSERT INTO pickup_addresses (id, owner_id, city_code, street, house_num, apartment_num) "
                        + "VALUES (?, ?, ?, NULL, '12', NULL)",
                newId(), owner.getId(), city.getCode()))
                .rootCause()
                .isInstanceOfSatisfying(SQLException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(3819));
    }
}