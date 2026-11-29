package com.shelfshare.backend.location;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LocationRequest(
        @NotBlank(message = "City is required") @Size(max = 50, message = "City must be at most 50 characters") String city,
        @NotBlank(message = "Street is required") @Size(max = 100, message = "Street must be at most 100 characters") String street,
        @Size(max = 10, message = "House number must be at most 10 characters") String houseNum,
        @Size(max = 10, message = "Apartment number must be at most 10 characters") String apartmentNum) {

    public LocationRequest { // compact constructor
        city = city == null ? null : city.strip();
        street = street == null ? null : street.strip();
        houseNum = blankToNull(houseNum);
        apartmentNum = blankToNull(apartmentNum);
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String stripped = value.strip();
        return stripped.isEmpty() ? null : stripped;
    }
}