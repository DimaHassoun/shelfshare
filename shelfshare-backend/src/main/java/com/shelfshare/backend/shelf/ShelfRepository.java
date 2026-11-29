package com.shelfshare.backend.shelf;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface ShelfRepository extends JpaRepository<Shelf, String> {
    Optional<Shelf> findByIdAndOwner_Id(String id, String ownerId);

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