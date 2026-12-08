package com.shelfshare.backend.bookshelf;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.shelf.Shelf;

public interface BookShelfRepository extends JpaRepository<BookShelf, BookShelfId> {
        long countByBook(Book book);

        long countByShelf(Shelf shelf);

        /*
         * Shared filter. A null parameter means "no filter". :pattern is already a
         * lower-case LIKE pattern with %, _ and \ escaped by the service.
         */
        String SHELF_FILTER = """
                        WHERE bs.shelf.id = :shelfId
                        AND (:status IS NULL OR b.status = :status)
                        AND (:genre IS NULL OR :genre MEMBER OF b.genres)
                        AND (:pattern IS NULL
                             OR LOWER(b.title) LIKE :pattern ESCAPE '\\'
                             OR LOWER(b.author) LIKE :pattern ESCAPE '\\')
                        """;

        /*
         * Step 1 of the shelf read: one page of book ids. No collection is fetched, so
         * ORDER BY and LIMIT run in SQL. The order comes from the Pageable's Sort,
         * which
         * is built only from the BookSort whitelist (always ends with b.id).
         * Plain join: no owner or account-status filter is applied here.
         */
        @Query(value = "SELECT b.id FROM BookShelf bs JOIN bs.book b "
                        + SHELF_FILTER, countQuery = "SELECT COUNT(bs) FROM BookShelf bs JOIN bs.book b "
                                        + SHELF_FILTER)
        Page<String> pageBookIds(@Param("shelfId") String shelfId,
                        @Param("status") BookStatus status,
                        @Param("genre") Genre genre,
                        @Param("pattern") String pattern,
                        Pageable pageable);

        /*
         * Step 2: load only those books with their genres in one statement. The result
         * order is not guaranteed; the service reorders by the id list from step 1.
         * The id list is never empty (the service skips this call for an empty page).
         */
        @Query("""
                        SELECT DISTINCT b FROM Book b
                        LEFT JOIN FETCH b.genres
                        WHERE b.id IN :ids
                        """)
        List<Book> findWithGenresByIdIn(@Param("ids") List<String> ids);

        /*
         * One statement for the whole page. LEFT JOIN keeps shelves with no links;
         * COUNT(bs.id.bookId) ignores the NULL a missing link produces, so an empty
         * shelf
         * gives 0 (COUNT(*) would give 1). Order comes from the Pageable
         * (server-chosen).
         * The count query is skipped by Spring Data when the first page is not full.
         */
        @Query(value = """
                        SELECT new com.shelfshare.backend.bookshelf.ShelfSummaryResponse(
                            s.id, s.name, s.owner.id, COUNT(bs.id.bookId))
                        FROM Shelf s
                        LEFT JOIN BookShelf bs ON bs.id.shelfId = s.id
                        WHERE s.owner.id = :ownerId
                        GROUP BY s.id, s.name, s.owner.id
                        """, countQuery = "SELECT COUNT(s) FROM Shelf s WHERE s.owner.id = :ownerId")
        Page<ShelfSummaryResponse> pageOwnSummaries(@Param("ownerId") String ownerId, Pageable pageable);
}