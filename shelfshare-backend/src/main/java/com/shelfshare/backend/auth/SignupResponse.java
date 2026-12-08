package com.shelfshare.backend.auth;

import com.shelfshare.backend.user.User;

/* What a new user gets back. No id, no email, no hash. */
public record SignupResponse(String username, String firstName, String lastName, boolean openLibrary) {

    /* Projects only the public signup fields from the newly created user. */
    public static SignupResponse from(User user) {
        return new SignupResponse(user.getUsername(), user.getFirstName(), user.getLastName(),
                user.isOpenLibrary());
    }
}