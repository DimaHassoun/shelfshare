package com.shelfshare.backend.book;

import java.util.Optional;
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
}
