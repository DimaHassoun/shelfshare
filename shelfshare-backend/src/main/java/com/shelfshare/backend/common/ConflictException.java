package com.shelfshare.backend.common;

public class ConflictException extends RuntimeException {

    private final String code;

    /* message and code must be constants, never user input. */
    public ConflictException(String message, String code) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}