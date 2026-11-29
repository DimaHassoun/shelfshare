package com.shelfshare.backend.bookshelf;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.SQLException;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.support.AbstractIntegrationTest;

class BookShelfRepositoryTest extends AbstractIntegrationTest {

        @Test
        void savesLinkWithCompositeIdWhenBookAndShelfBelongToSameOwner() {
                User owner = userRepository.saveAndFlush(new User("owner-" + UUID.randomUUID()));
                Shelf shelf = shelfRepository.saveAndFlush(new Shelf("Test Shelf", owner));
                Book book = bookRepository.saveAndFlush(new Book(
                                owner,
                                "Test Book",
                                "Test Author",
                                "Test Description",
                                Set.of(Genre.FICTION),
                                BookCondition.LIKE_NEW,
                                BookStatus.DISPLAY,
                                null));

                BookShelf saved = bookShelfRepository.saveAndFlush(new BookShelf(book, shelf));

                assertThat(saved.getId()).isEqualTo(new BookShelfId(book.getId(), shelf.getId()));
        }

        @Test
        void savesLinkWithBookOwnerId() {
                User owner = userRepository.saveAndFlush(new User("owner-" + UUID.randomUUID()));
                Shelf shelf = shelfRepository.saveAndFlush(new Shelf("Test Shelf", owner));
                Book book = bookRepository.saveAndFlush(new Book(
                                owner,
                                "Test Book",
                                "Test Author",
                                "Test Description",
                                Set.of(Genre.FICTION),
                                BookCondition.LIKE_NEW,
                                BookStatus.DISPLAY,
                                null));

                BookShelf saved = bookShelfRepository.saveAndFlush(new BookShelf(book, shelf));

                assertThat(saved.getOwnerId()).isEqualTo(owner.getId());
        }

        @Test
        void savedLinkExistsByCompositeId() {
                User owner = userRepository.saveAndFlush(new User("owner-" + UUID.randomUUID()));
                Shelf shelf = shelfRepository.saveAndFlush(new Shelf("Test Shelf", owner));
                Book book = bookRepository.saveAndFlush(new Book(
                                owner,
                                "Test Book",
                                "Test Author",
                                "Test Description",
                                Set.of(Genre.FICTION),
                                BookCondition.LIKE_NEW,
                                BookStatus.DISPLAY,
                                null));

                BookShelf saved = bookShelfRepository.saveAndFlush(new BookShelf(book, shelf));

                assertThat(bookShelfRepository.existsById(saved.getId())).isTrue();
        }

        @Test
        void rejectsLinkWhenBookAndShelfBelongToDifferentOwners() {
                User bookOwner = userRepository.saveAndFlush(new User("book-owner-" + UUID.randomUUID()));
                User shelfOwner = userRepository.saveAndFlush(new User("shelf-owner-" + UUID.randomUUID()));
                Book book = bookRepository.saveAndFlush(new Book(
                                bookOwner,
                                "Cross Owner Book",
                                "Test Author",
                                "Test Description",
                                Set.of(Genre.FICTION),
                                BookCondition.VERY_GOOD,
                                BookStatus.DISPLAY,
                                null));
                Shelf shelf = shelfRepository.saveAndFlush(new Shelf("Cross Owner Shelf", shelfOwner));

                assertThatThrownBy(() -> bookShelfRepository.saveAndFlush(new BookShelf(book, shelf)))
                                .isInstanceOf(DataIntegrityViolationException.class)
                                .rootCause()
                                .isInstanceOfSatisfying(SQLException.class,
                                                e -> assertThat(e.getErrorCode()).isEqualTo(1452));
        }

        @Test
        void rejectsDuplicateBookShelfLink() {
                User owner = userRepository.saveAndFlush(new User("d-" + UUID.randomUUID()));
                Shelf shelf = shelfRepository.saveAndFlush(new Shelf("Duplicate Shelf", owner));
                Book book = bookRepository.saveAndFlush(new Book(
                                owner,
                                "Duplicate Book",
                                "Test Author",
                                "Test Description",
                                Set.of(Genre.FICTION),
                                BookCondition.GOOD,
                                BookStatus.DISPLAY,
                                null));
                bookShelfRepository.saveAndFlush(new BookShelf(book, shelf));

                assertThatThrownBy(() -> {
                        jdbc.update(
                                        "INSERT INTO book_shelf (book_id, shelf_id, owner_id) VALUES (?, ?, ?)",
                                        book.getId(),
                                        shelf.getId(),
                                        owner.getId());
                })
                                .isInstanceOf(DataIntegrityViolationException.class)
                                .rootCause()
                                .isInstanceOfSatisfying(SQLException.class,
                                                e -> assertThat(e.getErrorCode()).isEqualTo(1062));
        }
}
