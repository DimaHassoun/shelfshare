package com.shelfshare.backend.bookshelf;

import java.io.Serializable;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class BookShelfId implements Serializable {
    @Column(name = "book_id")
    private String bookId;

    @Column(name = "shelf_id")
    private String shelfId;

    protected BookShelfId() {
    }

    public BookShelfId(String bookId, String shelfId) {
        this.bookId = bookId;
        this.shelfId = shelfId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o)
            return true;
        if (!(o instanceof BookShelfId that))
            return false;
        return Objects.equals(bookId, that.bookId)
                && Objects.equals(shelfId, that.shelfId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(bookId, shelfId);
    }

    @Override
    public String toString() {
        return "BookShelfId[bookId=" + bookId
                + ", shelfId=" + shelfId + "]";
    }

}
