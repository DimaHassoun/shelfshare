package com.shelfshare.backend.common;

/* Thrown when a logged-in user fails a password confirmation. The message is a constant. */
public class WrongPasswordException extends RuntimeException {

    public WrongPasswordException() {
        super("Wrong password");
    }
}