package com.shelfshare.backend.shelf;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface ShelfRepository extends JpaRepository<Shelf, String> {
        Optional<Shelf> findByIdAndOwner_Id(String id, String ownerId);

        Page<Shelf> findByOwner_Id(String ownerId, Pageable pageable);

        /*
         * Public read with the closed-library rule: a shelf is visible to its owner,
         * and to everybody else only while the owner's library is open.
         * A hidden shelf and a missing shelf both give an empty result.
         */
        @Query("""
                        SELECT s FROM Shelf s
                        JOIN s.owner o
                        WHERE s.id = :id
                        AND (o.id = :viewerId OR o.openLibrary = true)
                        """)
        Optional<Shelf> findVisibleById(@Param("id") String id, @Param("viewerId") String viewerId);

        /*
         * Name checks use the column collation (utf8mb4_0900_ai_ci), so "Mystery" and
         * "mystery" count as the same name. The unique index is the real guarantee.
         */
        @Query("SELECT COUNT(s) FROM Shelf s WHERE s.owner.id = :ownerId AND s.name = :name")
        long countByOwnerAndName(@Param("ownerId") String ownerId, @Param("name") String name);

        /* Same check for a rename: the shelf itself is excluded, so changing only the case is allowed. */
        @Query("""
                        SELECT COUNT(s) FROM Shelf s
                        WHERE s.owner.id = :ownerId AND s.name = :name AND s.id <> :excludeId
                        """)
        long countByOwnerAndNameExcluding(@Param("ownerId") String ownerId, @Param("name") String name,
                        @Param("excludeId") String excludeId);

        /*
         * Lock the selected Shelf so another transaction cannot simultaneously modify
         * it through a conflicting write lock.
         */
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT s FROM Shelf s
                        WHERE s.id = :id
                        AND s.owner.id = :ownerId
                        """)
        Optional<Shelf> findByIdAndOwner_IdForUpdate(
                        @Param("id") String id,
                        @Param("ownerId") String ownerId);
}