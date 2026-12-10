package com.shelfshare.backend.discover;

import com.fasterxml.jackson.annotation.JsonInclude;

/*
 * Discover card. NON_NULL: a missing name, bio or city is ABSENT from the JSON.
 * No id, no featuredAddressId, no contact details: the card links by username.
 * Also used as the JPQL constructor projection, so no entity is ever loaded.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record UserCardResponse(
        String username,
        String firstName,
        String lastName,
        String bio,
        String cityNameEn,
        String cityNameHe,
        long freeBookCount) {
}