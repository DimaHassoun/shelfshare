package com.shelfshare.backend.common;

/* Thrown when the server cannot take more expensive work right now (for example the hashing gate is full). */
public class ServerBusyException extends RuntimeException {

    public ServerBusyException() {
        super("Server busy");
    }
}