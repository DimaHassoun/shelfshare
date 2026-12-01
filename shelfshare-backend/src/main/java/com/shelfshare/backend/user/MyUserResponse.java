package com.shelfshare.backend.user;

/* Owner view: only ever returned by GET /api/users/me. Never use it for another user. */
public record MyUserResponse(
        String id,
        String username,
        String firstName,
        String lastName,
        String bio,
        boolean openLibrary,
        HandoffMethod preferredHandoff,
        String whatsAppNumber,
        boolean sharesWhatsApp) {

    public static MyUserResponse from(User user) {
        return new MyUserResponse(
                user.getId(),
                user.getUsername(),
                user.getFirstName(),
                user.getLastName(),
                user.getBio(),
                user.isOpenLibrary(),
                user.getPreferredHandoff(),
                user.getWhatsAppNumber(),
                user.isSharesWhatsApp());
    }
}