package com.shelfshare.backend.location;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.EntityGraph;

import jakarta.persistence.LockModeType;

public interface LocationRepository extends JpaRepository<Location, String> {

        long countByOwner_Id(String ownerId);

        @EntityGraph(attributePaths = "city")
        @Query("""
                        SELECT l FROM Location l
                        JOIN l.city c
                        WHERE l.owner.id = :ownerId
                        ORDER BY c.nameEn, c.nameHe, l.street, l.id
                        """)
        List<Location> findOwnLocationsOrdered(@Param("ownerId") String ownerId);

        /* Shown on the owner's open public profile. */
        @Query("""
                        SELECT new com.shelfshare.backend.location.PublicLocationResponse(
                            c.nameEn, c.nameHe, l.street, l.houseNum, l.apartmentNum)
                        FROM Location l JOIN l.city c
                        WHERE l.id = :id
                        """)
        Optional<PublicLocationResponse> findPublicLocationById(@Param("id") String id);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT l FROM Location l
                        WHERE l.id = :id
                        AND l.owner.id = :ownerId
                        """)
        Optional<Location> findByIdAndOwner_IdForUpdate(
                        @Param("id") String id,
                        @Param("ownerId") String ownerId);

}