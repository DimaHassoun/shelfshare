package com.shelfshare.backend.location;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cities")
public class CityController {
    private final CityService cityService;

    public CityController(CityService cityService) {
        this.cityService = cityService;
    }

    /*
     * Reference data is a short, unpaged list of about 1,300 rows.
     */
    @GetMapping
    public List<CityResponse> getCities() {
        return cityService.findAll();
    }
}
