package com.shelfshare.backend.user;

import com.fasterxml.jackson.annotation.JsonInclude;

/*
 * What OTHER people may see. NON_NULL: a field that is not shared is ABSENT from the JSON,
 * not null and not hidden by the UI. The decision is made in from(), once.
 * Never add id, featuredAddressId or sharesInstagram here.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PublicUserResponse(
        String username,
        String firstName,
        String lastName,
        String bio,
        boolean openLibrary,
        HandoffMethod preferredHandoff,
        String cityNameEn,
        String cityNameHe,
        String street,
        String houseNum,
        String apartmentNum,
        String instagramHandle) {

    /* City only: for places that must not show the address (the claim email). */
    public static PublicUserResponse from(User user, String cityNameEn, String cityNameHe) {
        return from(user, cityNameEn, cityNameHe, null, null, null);
    }

    public static PublicUserResponse from(User user, String cityNameEn, String cityNameHe,
            String street, String houseNum, String apartmentNum) {
        boolean openLibrary = user.isOpenLibrary();
        return new PublicUserResponse(
                user.getUsername(),
                user.getFirstName(),
                user.getLastName(),
                user.getBio(),
                openLibrary,
                openLibrary ? user.getPreferredHandoff() : null,
                openLibrary ? cityNameEn : null,
                openLibrary ? cityNameHe : null,
                openLibrary ? street : null,
                openLibrary ? houseNum : null,
                openLibrary ? apartmentNum : null,
                openLibrary && user.isSharesInstagram() ? user.getInstagramHandle() : null);
    }
}