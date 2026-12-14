package com.shelfshare.backend.book;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface BookRepository extends JpaRepository<Book, String> {
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("SELECT b FROM Book b WHERE b.id = :id")
        Optional<Book> findByIdForUpdate(@Param("id") String id);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                            SELECT b FROM Book b
                            WHERE b.id = :id
                            AND b.owner.id = :ownerId
                        """)
        Optional<Book> findByIdAndOwner_IdForUpdate(
                        @Param("id") String id,
                        @Param("ownerId") String ownerId);

        /*
         * Public read with the closed-library rule: visible to the owner, and to
         * everybody
         * else only while the owner's library is open. Loads the genres in the same
         * statement.
         */
        @EntityGraph(attributePaths = "genres")
        @Query("""
                            SELECT b FROM Book b
                            JOIN b.owner o
                            WHERE b.id = :id
                            AND (o.id = :viewerId OR (o.openLibrary = true
                                 AND o.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE))
                        """)
        Optional<Book> findVisibleWithGenresById(@Param("id") String id, @Param("viewerId") String viewerId);

        /* Filter */
        String BOOKS_FILTER = """
                        WHERE b.owner.id = :ownerId
                        AND (:status IS NULL OR b.status = :status)
                        AND (:genre IS NULL OR :genre MEMBER OF b.genres)
                        AND (:pattern IS NULL
                             OR LOWER(b.title) LIKE :pattern ESCAPE '\\'
                             OR LOWER(b.author) LIKE :pattern ESCAPE '\\')
                        """;

        /*
         * Step 1 of the books owner read: one page of book ids. No collection is
         * fetched, so
         * ORDER BY and LIMIT run in SQL. The order comes from the Pageable's Sort,
         * which
         * is built only from the BookSort whitelist (always ends with b.id).
         */
        @Query(value = "SELECT b.id FROM Book b "
                        + BOOKS_FILTER, countQuery = "SELECT COUNT(b) FROM Book b "
                                        + BOOKS_FILTER)
        Page<String> pageBookIds(@Param("ownerId") String ownerId,
                        @Param("status") BookStatus status,
                        @Param("genre") Genre genre,
                        @Param("pattern") String pattern,
                        Pageable pageable);

        @Query("""
                        SELECT DISTINCT b FROM Book b
                        LEFT JOIN FETCH b.genres
                        WHERE b.id IN :ids
                        """)
        List<Book> findWithGenresByIdIn(@Param("ids") List<String> ids);

}
