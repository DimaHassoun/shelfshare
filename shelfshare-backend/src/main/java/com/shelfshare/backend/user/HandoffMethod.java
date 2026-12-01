package com.shelfshare.backend.user;

/*
 * Stored as strings in users.preferred_handoff (max 30 chars, V12 CHECK).
 * Renaming or removing a constant needs a migration. Display labels live in the frontend.
 */
public enum HandoffMethod {
    NO_PREFERENCE,
    MEET_NEARBY,
    PICKUP_FROM_MY_LIBRARY,
    MESSAGE_ME_FIRST
}