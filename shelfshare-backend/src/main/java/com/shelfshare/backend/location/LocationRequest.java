package com.shelfshare.backend.location;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LocationRequest(
        @NotNull(message = "City is required") Integer cityCode,
        @Size(max = 100, message = "Street must be at most 100 characters") String street,
        @Size(max = 10, message = "House number must be at most 10 characters") String houseNum,
        @Size(max = 10, message = "Apartment number must be at most 10 characters") String apartmentNum) {

    public LocationRequest { // compact constructor
        street = blankToNull(street);
        houseNum = blankToNull(houseNum);
        apartmentNum = blankToNull(apartmentNum);
    }

    @JsonIgnore
    @AssertTrue(message = "Street is required when a house or apartment number is given")
    public boolean isStreetPresentWithNumbers() {
        return street != null || (houseNum == null && apartmentNum == null);
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String stripped = value.strip();
        return stripped.isEmpty() ? null : stripped;
    }
}