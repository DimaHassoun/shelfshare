package com.shelfshare.backend.book;

import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface BookRepository extends JpaRepository<Book, String> {
    Optional<Book> findByIdAndOwner_Id(String id, String ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
                SELECT b FROM Book b
                WHERE b.id = :id
                AND b.owner.id = :ownerId
            """)
    Optional<Book> findByIdAndOwner_IdForUpdate(
            @Param("id") String id,
            @Param("ownerId") String ownerId);

    /* Public read: loads the book and its genres in one statement. */
    @EntityGraph(attributePaths = "genres")
    Optional<Book> findWithGenresById(String id);
}
