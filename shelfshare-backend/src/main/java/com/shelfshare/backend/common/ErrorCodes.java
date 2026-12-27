package com.shelfshare.backend.common;

/*
 * Stable machine-readable codes for 409 responses (property "code" of the ProblemDetail).
 * Constants only: a code never contains user input.
 */
public final class ErrorCodes {

    public static final String SHELF_NAME_TAKEN = "SHELF_NAME_TAKEN";
    public static final String SHELF_NOT_EMPTY = "SHELF_NOT_EMPTY";
    public static final String LAST_SHELF = "LAST_SHELF";
    public static final String SAME_SHELF = "SAME_SHELF";
    public static final String BOOK_ALREADY_ON_SHELF = "BOOK_ALREADY_ON_SHELF";
    public static final String LOCATION_LIMIT = "LOCATION_LIMIT";
    public static final String USERNAME_TAKEN = "USERNAME_TAKEN";
    public static final String EMAIL_TAKEN = "EMAIL_TAKEN";
    public static final String USERNAME_RESERVED = "USERNAME_RESERVED";
    public static final String INVALID_CREDENTIALS = "INVALID_CREDENTIALS";
    /* A rate limit was exceeded (429). */
    public static final String RATE_LIMITED = "RATE_LIMITED";
    /* A database constraint fired that no service translated. */
    public static final String DATA_CONFLICT = "DATA_CONFLICT";
    /* Password confirmation failed (403). */
    public static final String WRONG_PASSWORD = "WRONG_PASSWORD";
    /*
     * A request was rejected by Spring Security (for example a missing or wrong
     * CSRF token) (403).
     */
    public static final String ACCESS_DENIED = "ACCESS_DENIED";
    /*
     * The account is pending deletion and the request is not on the
     * ActiveAccountFilter allowlist (403).
     */
    public static final String ACCOUNT_PENDING_DELETION = "ACCOUNT_PENDING_DELETION";
    /* Cancel refused: the grace period is over (409). */
    public static final String DELETION_ALREADY_DUE = "DELETION_ALREADY_DUE";
    public static final String ALREADY_REQUESTED = "ALREADY_REQUESTED";
    public static final String REQUEST_LIMIT = "REQUEST_LIMIT";
    public static final String OWN_BOOK = "OWN_BOOK";
    public static final String BOOK_NOT_REQUESTABLE = "BOOK_NOT_REQUESTABLE";
    /* The cap on live demo accounts is reached (409). */
    public static final String DEMO_FULL = "DEMO_FULL";

    private ErrorCodes() {
    }
}