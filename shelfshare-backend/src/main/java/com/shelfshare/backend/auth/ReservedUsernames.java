package com.shelfshare.backend.auth;

import java.util.Set;

/*
 * Names nobody may register: impersonation and internal words.
 * Compared after normalization (NFKC, lower-case), so fullwidth look-alikes are caught too.
 * "me" is listed even though it is shorter than the username minimum, in case that minimum is lowered:
 * the literal /api/users/me route wins over /api/users/{username}.
 */
final class ReservedUsernames {

    private static final Set<String> RESERVED = Set.of(
            "me", "admin", "administrator", "root", "support", "shelfshare", "api", "null", "undefined",
            "system", "moderator", "staff", "help", "info", "contact", "security", "settings", "users",
            "shelves", "library", "login", "signup", "logout", "discover", "profile", "account", "www",
            "mail", "postmaster", "webmaster", "owner", "official", "team", "anonymous");

    private ReservedUsernames() {
    }

    /* Checks membership against the already-normalized reserved-name set. */
    static boolean contains(String normalizedUsername) {
        return RESERVED.contains(normalizedUsername);
    }
}