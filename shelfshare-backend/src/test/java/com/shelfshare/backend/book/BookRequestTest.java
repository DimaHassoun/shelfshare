package com.shelfshare.backend.book;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

class BookRequestTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    // Testing status and price
    @Test
    void acceptsForSaleWithPositivePrice() {
        assertRequestValidity(BookStatus.FOR_SALE, "0.01", null);
    }

    @Test
    void acceptsForSaleAtMaximumPrice() {
        assertRequestValidity(BookStatus.FOR_SALE, "1500.00", null);
    }

    @Test
    void rejectsForSaleAboveMaximumPrice() {
        assertRequestValidity(BookStatus.FOR_SALE, "1500.01", "price");
    }

    @Test
    void rejectsForSaleWithZeroPrice() {
        assertRequestValidity(BookStatus.FOR_SALE, "0", "onSaleConsistent");
    }

    @Test
    void rejectsForSaleWithNegativePrice() {
        assertRequestValidity(BookStatus.FOR_SALE, "-1", "onSaleConsistent");
    }

    @Test
    void acceptsDisplayWithoutPrice() {
        assertRequestValidity(BookStatus.DISPLAY, null, null);
    }

    @Test
    void rejectsDisplayWithPrice() {
        assertRequestValidity(BookStatus.DISPLAY, "1", "onSaleConsistent");
    }

    @Test
    void acceptsGiveawayWithoutPrice() {
        assertRequestValidity(BookStatus.GIVEAWAY, null, null);
    }

    @Test
    void rejectsGiveawayWithPrice() {
        assertRequestValidity(BookStatus.GIVEAWAY, "1", "onSaleConsistent");
    }

    @Test
    void rejectsMissingStatusWithPrice() {
        assertRequestValidity(null, "1", "status");
    }

    @Test
    void rejectsMissingStatusAndPrice() {
        assertRequestValidity(null, null, "status");
    }

    // Test genres
    @Test
    void acceptsOneGenre() {
        assertGenresValidity(Set.of(Genre.FANTASY), null);
    }

    @Test
    void acceptsExactlyMaxGenres() {
        assertGenresValidity(
                Arrays.stream(Genre.values()).limit(Book.MAX_GENRES).collect(Collectors.toSet()),
                null);
    }

    @Test
    void rejectsOneMoreThanMaxGenres() {
        assertGenresValidity(
                Arrays.stream(Genre.values()).limit(Book.MAX_GENRES + 1).collect(Collectors.toSet()),
                "genres");
    }

    @Test
    void rejectsMissingGenres() {
        assertGenresValidity(null, "genres");
    }

    @Test
    void rejectsEmptyGenres() {
        assertGenresValidity(Set.of(), "genres");
    }

    private void assertGenresValidity(Set<Genre> genres, String expectedViolationPath) {
        Set<String> expected = expectedViolationPath == null ? Set.of() : Set.of(expectedViolationPath);

        assertEquals(expected, genresViolationPaths(genres));
    }

    private Set<String> genresViolationPaths(Set<Genre> genres) {
        BookRequest request = new BookRequest(
                "Title",
                "Author",
                "Description",
                genres,
                BookCondition.GOOD,
                BookStatus.DISPLAY,
                null);

        return validator.validate(request)
                .stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());
    }

    private void assertRequestValidity(BookStatus status, String price, String expectedViolationPath) {
        BookRequest request = new BookRequest(
                "Title",
                "Author",
                "Description",
                Set.of(Genre.FANTASY),
                BookCondition.GOOD,
                status,
                price == null ? null : new BigDecimal(price));

        Set<String> actualViolationPaths = validator.validate(request)
                .stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());

        Set<String> expectedViolationPaths = expectedViolationPath == null
                ? Set.of()
                : Set.of(expectedViolationPath);

        assertEquals(
                expectedViolationPaths,
                actualViolationPaths,
                status + " with price " + price);
    }

    // Test Length
    @Test
    void rejectsTitleLongerThanMaxLength() {
        assertLengthValidity("T".repeat(151), "Author", "Description", "title");
    }

    @Test
    void rejectsBlankTitle() {
        assertLengthValidity("   ", "Author", "Description", "title");
    }

    @Test
    void rejectsAuthorLongerThanMaxLength() {
        assertLengthValidity("Title", "A".repeat(101), "Description", "author");
    }

    @Test
    void rejectsBlankAuthor() {
        assertLengthValidity("Title", "   ", "Description", "author");
    }

    @Test
    void rejectsDescriptionLongerThanMaxLength() {
        assertLengthValidity("Title", "Author", "D".repeat(1001), "description");
    }

    @Test
    void rejectsBlankDescription() {
        assertLengthValidity("Title", "Author", "     ", "description");
    }

    private void assertLengthValidity(String title, String author, String description, String expectedViolationPath) {
        BookRequest request = new BookRequest(
                title,
                author,
                description,
                Set.of(Genre.FANTASY),
                BookCondition.GOOD,
                BookStatus.DISPLAY,
                null);

        Set<String> actualViolationPaths = validator.validate(request)
                .stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());

        Set<String> expectedViolationPaths = expectedViolationPath == null
                ? Set.of()
                : Set.of(expectedViolationPath);

        assertEquals(expectedViolationPaths, actualViolationPaths);
    }
}
