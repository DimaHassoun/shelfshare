package com.shelfshare.backend.auth;

import java.time.Instant;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, String> {

    /* Cheap pre-check: lets us reject a garbage token before running Argon2. */
    boolean existsByTokenHashAndExpiresAtAfter(String tokenHash, Instant now);

    /*
     * Plain read (no lock): only to learn the user id, so the user row can be
     * locked FIRST.
     */
    @Query("SELECT t.userId FROM PasswordResetToken t WHERE t.tokenHash = :tokenHash")
    Optional<String> findUserIdByTokenHash(@Param("tokenHash") String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM PasswordResetToken t WHERE t.tokenHash = :tokenHash")
    Optional<PasswordResetToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    /*
     * Bulk delete: it runs immediately, BEFORE the insert of the new token. A
     * derived delete would be
     * flushed after the insert and violate uk_password_reset_tokens_user.
     * flushAutomatically writes pending changes first. clearAutomatically is
     * deliberately NOT used: it would
     * detach an already loaded entity (the locked User) and silently lose a later
     * change to it.
     */
    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM PasswordResetToken t WHERE t.userId = :userId")
    void deleteAllForUser(@Param("userId") String userId);
}