package com.shelfshare.backend.bookshelf;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.shelf.Shelf;

public interface BookShelfRepository extends JpaRepository<BookShelf, BookShelfId> {
    long countByBook(Book book);

    long countByShelf(Shelf shelf);

    /**
     * Loads the books on a shelf together with their genres in one statement
     * (fetch join). Ordered by title, then id. Plain join: no owner or
     * account-status filter is applied here.
     * DISTINCT removes the duplicate Book rows that the genre join creates.
     * Not safe to combine with paging: a collection fetch makes Hibernate page in memory.
     */
    @Query("""
            SELECT DISTINCT b
            FROM BookShelf bs
            JOIN bs.book b
            LEFT JOIN FETCH b.genres
            WHERE bs.shelf.id = :shelfId
            ORDER BY b.title ASC, b.id ASC
            """)
    List<Book> findBooksWithGenresByShelfId(@Param("shelfId") String shelfId);
}