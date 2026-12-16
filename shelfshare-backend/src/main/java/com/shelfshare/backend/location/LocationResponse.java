package com.shelfshare.backend.location;

public record LocationResponse(
        String id,
        String ownerId,
        CityResponse city,
        String street,
        String houseNum,
        String apartmentNum) {

    public static LocationResponse from(Location location) {
        return new LocationResponse(
                location.getId(),
                location.getOwnerId(),
                new CityResponse(location.getCity().getCode(),
                        location.getCity().getNameEn(),
                        location.getCity().getNameHe()),
                location.getStreet(),
                location.getHouseNum(),
                location.getApartmentNum());
    }
}