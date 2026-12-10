package com.shelfshare.backend.discover;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.user.User;

public interface DiscoverRepository extends Repository<User, String> {

    /*
     * ONE statement for the whole page: city and free-book count come from joins,
     * not from a query per card. Only one multi-valued join (books), so COUNT(b) is
     * exact; if another collection join is ever added, switch to COUNT(DISTINCT b).
     * All non-aggregated columns are in GROUP BY (MySQL ONLY_FULL_GROUP_BY).
     * The count query is skipped by Spring Data when the first page is not full.
     */
    @Query(value = """
            SELECT new com.shelfshare.backend.discover.UserCardResponse(
                u.username, u.firstName, u.lastName, u.bio, c.nameEn, c.nameHe, COUNT(b))
            FROM User u
            LEFT JOIN Location l ON l.id = u.featuredAddressId
            LEFT JOIN l.city c
            LEFT JOIN Book b ON b.owner.id = u.id AND b.status = :freeStatus
                        WHERE u.openLibrary = true
            AND u.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE
            GROUP BY u.id, u.username, u.firstName, u.lastName, u.bio, c.nameEn, c.nameHe
            """, countQuery = "SELECT COUNT(u) FROM User u WHERE u.openLibrary = true "
                    + "AND u.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE")
    Page<UserCardResponse> pageCards(@Param("freeStatus") BookStatus freeStatus, Pageable pageable);
}