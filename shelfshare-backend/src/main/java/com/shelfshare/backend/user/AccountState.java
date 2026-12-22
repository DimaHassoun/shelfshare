package com.shelfshare.backend.user;

/* What the per-request filter needs from the user row: one primary-key read. */
public record AccountState(AccountStatus status, int credentialsVersion) {
}