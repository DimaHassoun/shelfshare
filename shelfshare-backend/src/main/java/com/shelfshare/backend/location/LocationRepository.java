package com.shelfshare.backend.location;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface LocationRepository extends JpaRepository<Location, String> {

        long countByOwner_Id(String ownerId);

        List<Location> findByOwner_IdOrderByCityAscStreetAscIdAsc(String ownerId);

        /* Public tier: city only. Never select street, house or apartment here. */
        @Query("SELECT l.city FROM Location l WHERE l.id = :id")
        Optional<String> findCityById(@Param("id") String id);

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