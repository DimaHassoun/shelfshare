package com.shelfshare.backend.user;

/* The only credential data login needs. Never returned to a client. */
public record LoginAccount(String id, String email, String passwordHash, int credentialsVersion) {

    /* A record prints every component by default: never print the hash. */
    @Override
    public String toString() {
        return "LoginAccount[id=" + id + "]";
    }
}