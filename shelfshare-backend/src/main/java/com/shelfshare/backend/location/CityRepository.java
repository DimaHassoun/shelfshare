package com.shelfshare.backend.location;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CityRepository extends JpaRepository<City, Integer> {
    List<City> findAllByOrderByNameEnAscNameHeAscCodeAsc();
}
