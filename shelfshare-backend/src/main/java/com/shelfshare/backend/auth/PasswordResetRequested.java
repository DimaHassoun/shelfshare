package com.shelfshare.backend.auth;

/* The raw token lives only in memory, inside this event. It is never printed. */
public record PasswordResetRequested(String userId, String token) {

    @Override
    public String toString() {
        return "PasswordResetRequested[userId=" + userId + "]";
    }
}