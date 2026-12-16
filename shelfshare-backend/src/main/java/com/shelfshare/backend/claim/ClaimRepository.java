package com.shelfshare.backend.claim;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface ClaimRepository extends JpaRepository<Claim, String> {
    boolean existsByBook_IdAndRequester_Id(String bookId, String requesterId);

    long countByRequester_Id(String requesterId);

    @Query("""
            SELECT c.book.id FROM Claim c
            WHERE c.id = :claimId
              AND c.book.owner.id = :ownerId
              AND c.requester.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE
            """)
    Optional<String> findIncomingBookId(@Param("claimId") String claimId,
            @Param("ownerId") String ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Claim c WHERE c.id = :claimId")
    Optional<Claim> findByIdForUpdate(@Param("claimId") String claimId);

    @Query(value = """
            SELECT new com.shelfshare.backend.claim.IncomingClaimResponse(
                c.id, b.id, b.title, b.author, r.username, c.createdAt)
            FROM Claim c
            JOIN c.book b
            JOIN b.owner o
            JOIN c.requester r
            WHERE o.id = :ownerId
              AND r.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE
            ORDER BY b.title, b.id, c.createdAt, c.id
            """,
            countQuery = """
                    SELECT COUNT(c)
                    FROM Claim c
                    JOIN c.book b
                    JOIN b.owner o
                    JOIN c.requester r
                    WHERE o.id = :ownerId
                      AND r.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE
                    """)
    Page<IncomingClaimResponse> pageIncoming(@Param("ownerId") String ownerId, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "DELETE FROM book_requests WHERE book_id = :bookId", nativeQuery = true)
    void deleteByBookId(@Param("bookId") String bookId);
}
