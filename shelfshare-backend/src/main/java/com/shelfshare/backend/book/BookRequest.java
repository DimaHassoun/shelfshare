package com.shelfshare.backend.book;

import java.math.BigDecimal;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record BookRequest(
        @NotBlank(message = "Title is required") @Size(max = 150, message = "Title of a book must be at most 150 characters") String title,

        @NotBlank(message = "Author is required") @Size(max = 100, message = "Author must be at most 100 characters") String author,

        @NotBlank(message = "Description is required") @Size(max = 1000, message = "Description must be at most 1000 characters") String description,

        @NotEmpty(message = "Choose at least one genre") @Size(max = Book.MAX_GENRES, message = "A book can have at most "+Book.MAX_GENRES+" genres") Set<@NotNull(message = "Genre must not be null") Genre> genres,
        
        @NotNull(message = "Condition is required") BookCondition condition,

        @NotNull(message = "Status is required") BookStatus status,

        @DecimalMax(value = MAX_BOOK_PRICE, message = "Price must be at most " + MAX_BOOK_PRICE
                + "₪") @Digits(integer = 8, fraction = 2, message = "Invalid price") BigDecimal price) {
    // A price constant
    private static final String MAX_BOOK_PRICE = "1500";

    @JsonIgnore
    @AssertTrue(message = "FOR_SALE books require a price greater than zero; DISPLAY and GIVEAWAY books must not have a price")
    public boolean isOnSaleConsistent() {
        if (status == null)
            return true; // @NotNull reports that already
        if (status == BookStatus.FOR_SALE) {
            return price != null && price.signum() > 0;
        }
        return price == null;
    }

}