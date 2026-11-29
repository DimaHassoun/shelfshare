package com.shelfshare.backend.common;

/* common must not depend on any feature */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String resource, String id) {
        super(resource + " with id " + id + " was not found");
    }

    /* For cases with no single id (e.g. a missing book/shelf link). Pass a constant message, never user input. */
    public ResourceNotFoundException(String message) {
        super(message);
    }
}