package com.shelfshare.backend.user;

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

    @Query("""
            SELECT u FROM User u
            WHERE u.username =:username and u.openLibrary = true""")
    Optional<User> findByUsername(@Param("username") String username);

    /* Exact comparison: the columns use utf8mb4_0900_as_cs and callers pass normalized values. */
    boolean existsByUsername(String username);

    boolean existsByEmail(String email);
}