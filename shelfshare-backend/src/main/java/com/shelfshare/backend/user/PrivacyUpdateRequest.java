package com.shelfshare.backend.user;

import java.util.Locale;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record PrivacyUpdateRequest(@NotNull(message = "Open library flag is required") Boolean openLibrary,
        @NotNull(message = "Instagram sharing flag is required") Boolean sharesInstagram,
        @NotNull(message = "Preferred handoff method is required") HandoffMethod preferredHandoff,
        @Pattern(regexp = INSTAGRAM_HANDLE_REGEX, message = "Invalid Instagram username") String instagramHandle) {

    /*
     * Applied after normalization: 1 to 30 characters of a-z 0-9 . _ ; no leading or trailing
     * period and no two periods in a row. Nothing in it can break out of a URL path.
     */
    static final String INSTAGRAM_HANDLE_REGEX = "^(?!.*\\.\\.)(?!\\.)(?!.*\\.$)[a-z0-9._]{1,30}$";

    public PrivacyUpdateRequest {
        instagramHandle = normalizeHandle(instagramHandle);
    }

    /* strip, drop one leading "@", lower-case with a fixed locale; blank means "not set". */
    private static String normalizeHandle(String raw) {
        if (raw == null) {
            return null;
        }
        String handle = raw.strip();
        if (handle.startsWith("@")) {
            handle = handle.substring(1);
        }
        handle = handle.toLowerCase(Locale.ROOT);
        return handle.isEmpty() ? null : handle;
    }

    @JsonIgnore
    @AssertTrue(message = "Cannot share an Instagram username that is not set")
    public boolean isSharingConsistent() {
        if (sharesInstagram == null)
            return true; // @NotNull
        return !sharesInstagram || instagramHandle != null;
    }

    @Override
    public String toString() {
        return "PrivacyUpdateRequest[openLibrary=" + openLibrary + ", sharesInstagram=" + sharesInstagram
                + ", preferredHandoff=" + preferredHandoff + "]";
    }
}