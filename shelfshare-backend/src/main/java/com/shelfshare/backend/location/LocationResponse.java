package com.shelfshare.backend.location;

public record LocationResponse(
        String id,
        String ownerId,
        String city,
        String street,
        String houseNum,
        String apartmentNum) {

    public static LocationResponse from(Location location) {
        return new LocationResponse(
                location.getId(),
                location.getOwnerId(),
                location.getCity(),
                location.getStreet(),
                location.getHouseNum(),
                location.getApartmentNum());
    }
}