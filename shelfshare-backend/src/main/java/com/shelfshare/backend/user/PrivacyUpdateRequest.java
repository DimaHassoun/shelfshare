package com.shelfshare.backend.user;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record PrivacyUpdateRequest(@NotNull(message = "Open library flag is required") Boolean openLibrary,
        @NotNull(message = "WhatsApp sharing flag is required") Boolean sharesWhatsApp,
        @NotNull(message = "Preferred handoff method is required") HandoffMethod preferredHandoff,
        @Pattern(regexp = "^\\+[1-9][0-9]{7,14}$", message = "Invalid WhatsApp number") String whatsAppNumber) {
    public PrivacyUpdateRequest {
        whatsAppNumber = (whatsAppNumber == null || whatsAppNumber.isBlank()) ? null : whatsAppNumber.strip();
    }

    @JsonIgnore
    @AssertTrue(message = "Cannot share a phone number that is not set")
    public boolean isSharingConsistent() {
        if (sharesWhatsApp == null)
            return true; // @NotNull
        return !sharesWhatsApp || whatsAppNumber != null;
    }

    @Override
    public String toString() {
        return "PrivacyUpdateRequest[openLibrary=" + openLibrary + ", sharesWhatsApp=" + sharesWhatsApp
                + ", preferredHandoff=" + preferredHandoff + "]";
    }
}
