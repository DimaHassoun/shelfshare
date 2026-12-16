package com.shelfshare.backend.discover;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import com.shelfshare.backend.book.Genre;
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
                        AND u.id <> :viewerId
                        AND (:cityCode IS NULL OR c.code = :cityCode)
                        AND (:pattern IS NULL OR LOWER(u.username) LIKE :pattern ESCAPE '\\')
                        GROUP BY u.id, u.username, u.firstName, u.lastName, u.bio, c.nameEn, c.nameHe
                        """, countQuery = """
                        SELECT COUNT(u) FROM User u
                        LEFT JOIN Location l ON l.id = u.featuredAddressId
                        LEFT JOIN l.city c
                        WHERE u.openLibrary = true
                        AND u.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE
                        AND u.id <> :viewerId
                        AND (:cityCode IS NULL OR c.code = :cityCode)
                        AND (:pattern IS NULL OR LOWER(u.username) LIKE :pattern ESCAPE '\\')
                        """)
        Page<UserCardResponse> pageCards(
                        @Param("freeStatus") BookStatus freeStatus,
                        @Param("viewerId") String viewerId,
                        @Param("cityCode") Integer cityCode,
                        @Param("pattern") String pattern,
                        Pageable pageable);

        /*
         * Discover books: books of OTHER users whose library is open and whose account
         * is ACTIVE, in the page AND the count query. cityCode filters on the owner's
         * public (featured) location only, so the street is never used or exposed.
         * A null parameter means "no filter". :pattern is a lower-case LIKE pattern
         * already escaped by SearchPattern. No collection is fetched here, so ORDER BY
         * and LIMIT run in SQL; the sort comes from the BookSort whitelist (ends in
         * b.id).
         */
        String DISCOVER_BOOKS_FILTER = """
                        FROM Book b
                        JOIN b.owner o
                        LEFT JOIN Location l ON l.id = o.featuredAddressId
                        WHERE o.openLibrary = true
                        AND o.accountStatus = com.shelfshare.backend.user.AccountStatus.ACTIVE
                        AND o.id <> :viewerId
                        AND (:status IS NULL OR b.status = :status)
                        AND (:genre IS NULL OR :genre MEMBER OF b.genres)
                        AND (:cityCode IS NULL OR l.city.code = :cityCode)
                        AND (:pattern IS NULL
                             OR LOWER(b.title) LIKE :pattern ESCAPE '\\'
                             OR LOWER(b.author) LIKE :pattern ESCAPE '\\')
                        """;

        @Query(value = "SELECT b.id " + DISCOVER_BOOKS_FILTER, countQuery = "SELECT COUNT(b) " + DISCOVER_BOOKS_FILTER)
        Page<String> pageBookIds(
                        @Param("viewerId") String viewerId,
                        @Param("status") BookStatus status,
                        @Param("genre") Genre genre,
                        @Param("cityCode") Integer cityCode,
                        @Param("pattern") String pattern,
                        Pageable pageable);
}