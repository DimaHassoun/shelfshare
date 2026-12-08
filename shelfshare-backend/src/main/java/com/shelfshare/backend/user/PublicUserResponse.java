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
        String city,
        String instagramHandle) {

    public static PublicUserResponse from(User user, String city) {
        boolean openLibrary = user.isOpenLibrary();
        return new PublicUserResponse(
                user.getUsername(),
                user.getFirstName(),
                user.getLastName(),
                user.getBio(),
                openLibrary,
                openLibrary ? user.getPreferredHandoff() : null,
                openLibrary ? city : null,
                openLibrary && user.isSharesInstagram() ? user.getInstagramHandle() : null);
    }
}