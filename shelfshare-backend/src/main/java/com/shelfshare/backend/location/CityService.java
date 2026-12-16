package com.shelfshare.backend.location;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.InvalidRequestException;

@Service
public class CityService {
    static final String MSG_UNKNOWN_CITY = "Unknown city";

    private final CityRepository cityRepository;

    public CityService(CityRepository cityRepository) {
        this.cityRepository = cityRepository;
    }

    @Transactional(readOnly = true)
    public List<CityResponse> findAll() {
        return cityRepository.findAllByOrderByNameEnAscNameHeAscCodeAsc()
                .stream()
                .map(city -> new CityResponse(city.getCode(), city.getNameEn(), city.getNameHe()))
                .toList();
    }

    @Transactional(readOnly = true)
    public City getByCode(int code) {
        return cityRepository.findById(code)
                .orElseThrow(() -> new InvalidRequestException(MSG_UNKNOWN_CITY));
    }
}
