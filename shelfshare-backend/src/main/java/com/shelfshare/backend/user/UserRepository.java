package com.shelfshare.backend.user;

import java.time.Instant;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface UserRepository extends JpaRepository<User, String> {
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT u FROM User u
                        WHERE u.id =:id """)
        Optional<User> findUserById_ForUpdate(@Param("id") String id);

        /*
         * Public read: visible = open library AND ACTIVE (allowlist, so a future status
         * is hidden by default).
         */
        @Query("""
                        SELECT u FROM User u
                        WHERE u.username =:username and u.openLibrary = true
                        AND u.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE
                        AND (u.demoExpiresAt IS NULL OR u.demoExpiresAt > :now)
                        """)
        Optional<User> findByUsername(@Param("username") String username, @Param("now") Instant now);

        /*
         * Status and credentials version in one primary-key read, for the per-request
         * check.
         * Empty when the account is gone or expired. One primary-key read per request.
         */
        @Query("SELECT new com.shelfshare.backend.user.AccountState(u.accountStatus, u.credentialsVersion) "
                        + "FROM User u WHERE u.id = :id "
                        + "AND (u.demoExpiresAt IS NULL OR u.demoExpiresAt > :now)")
        Optional<AccountState> findAccountStateById(@Param("id") String id, @Param("now") Instant now);

        long countByDemoExpiresAtAfter(Instant now);

        /*
         * Exact match on the normalized email (column collation utf8mb4_0900_as_cs). No
         * open-library filter: login must work for closed libraries.
         */
        Optional<User> findByEmail(String email);

        boolean existsByUsername(String username);

        boolean existsByEmail(String email);
}