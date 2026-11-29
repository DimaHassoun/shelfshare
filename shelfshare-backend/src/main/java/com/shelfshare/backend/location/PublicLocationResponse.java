package com.shelfshare.backend.location;

public record PublicLocationResponse(String city) {
    public static PublicLocationResponse from(String city) {
        return new PublicLocationResponse(city);
    }
}
