package com.shelfshare.backend.bookshelf;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.shelf.Shelf;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import jakarta.persistence.FetchType;

@Entity
@Table(name = "book_shelf")
public class BookShelf {
    @EmbeddedId
    private BookShelfId id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("bookId")
    @JoinColumn(name = "book_id")
    private Book book;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("shelfId")
    @JoinColumn(name = "shelf_id")
    private Shelf shelf;

    @Column(name = "owner_id", nullable = false, updatable = false)
    private String ownerId;

    protected BookShelf() {
    }

    public BookShelf(Book book, Shelf shelf) {
        this.id = new BookShelfId(book.getId(), shelf.getId());
        this.book = book;
        this.shelf = shelf;
        this.ownerId=book.getOwnerId();
    }

    public BookShelfId getId() {
        return id;
    }

    public Book getBook() {
        return book;
    }

    public Shelf getShelf() {
        return shelf;
    }

    public String getOwnerId() {
        return ownerId;
    }


}
