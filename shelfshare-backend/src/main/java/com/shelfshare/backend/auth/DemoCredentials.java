package com.shelfshare.backend.auth;

/* Returned once. toString hides both values. */
record DemoCredentials(String email, String password) {
    @Override
    public String toString() {
        return "DemoCredentials[]";
    }
}