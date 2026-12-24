package com.shelfshare.backend.location;

/* The shared location of a user. Everything except the city may be null. */
public record PublicLocationResponse(String nameEn, String nameHe, String street, String houseNum, String apartmentNum) {
}
