package com.shelfshare.backend.demo;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.book.BookCondition;
import com.shelfshare.backend.book.BookRequest;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.bookshelf.BookShelfService;
import com.shelfshare.backend.shelf.ShelfRequest;
import com.shelfshare.backend.shelf.ShelfService;

/* Invented shelves and books for a new "Try the demo" account. */
@Component
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
public class SampleLibrary {

    record SampleShelf(ShelfRequest shelf, List<BookRequest> books) {
    }

    static final List<SampleShelf> SHELVES = List.of(
            new SampleShelf(new ShelfRequest("Favorites"), List.of(
                    new BookRequest("The Lighthouse Cartographer", "Noa Ben-Ari",
                            "A mapmaker discovers an island that appears only at low tide.",
                            Set.of(Genre.FANTASY, Genre.ADVENTURE),
                            BookCondition.VERY_GOOD, BookStatus.DISPLAY, null),
                    new BookRequest("Quiet Numbers", "Daniel Mor",
                            "Short essays on the patterns hiding in everyday life.",
                            Set.of(Genre.NON_FICTION, Genre.SCIENCE),
                            BookCondition.LIKE_NEW, BookStatus.DISPLAY, null))),
            new SampleShelf(new ShelfRequest("To Pass On"), List.of(
                    new BookRequest("The Last Bus to Carmel", "Maya Stern",
                            "A missing passenger and a driver who remembers too much.",
                            Set.of(Genre.MYSTERY, Genre.THRILLER),
                            BookCondition.GOOD, BookStatus.FOR_SALE, new BigDecimal("35.00")),
                    new BookRequest("Soup for Rainy Days", "Eli Carmon",
                            "Simple seasonal recipes, with notes in the margins.",
                            Set.of(Genre.COOKING),
                            BookCondition.WELL_LOVED, BookStatus.GIVEAWAY, null))));

    private final ShelfService shelfService;
    private final BookShelfService bookShelfService;

    SampleLibrary(ShelfService shelfService, BookShelfService bookShelfService) {
        this.shelfService = shelfService;
        this.bookShelfService = bookShelfService;
    }

    /* MANDATORY: the samples are saved together with the account, or not at all. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void addFor(String ownerId) {
        for (SampleShelf sample : SHELVES) {
            String shelfId = shelfService.createShelfFor(ownerId, sample.shelf()).id();
            sample.books().forEach(book -> bookShelfService.createBookOnShelfFor(ownerId, shelfId, book));
        }
    }
}