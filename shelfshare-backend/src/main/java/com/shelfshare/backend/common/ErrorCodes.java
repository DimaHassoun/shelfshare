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
    /* A database constraint fired that no service translated. */
    public static final String DATA_CONFLICT = "DATA_CONFLICT";

    private ErrorCodes() {
    }
}