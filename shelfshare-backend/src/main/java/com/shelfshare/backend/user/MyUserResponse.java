package com.shelfshare.backend.user;

import java.time.Instant;

/* Owner view: only ever returned by GET /api/users/me. Never use it for another user. */
public record MyUserResponse(
        String id,
        String username,
        String firstName,
        String lastName,
        String bio,
        boolean openLibrary,
        HandoffMethod preferredHandoff,
        String instagramHandle,
        boolean sharesInstagram,
        String featuredAddressId,
        AccountStatus accountStatus,
        Instant deletionRequestedAt) {

    public static MyUserResponse from(User user) {
        return new MyUserResponse(
                user.getId(),
                user.getUsername(),
                user.getFirstName(),
                user.getLastName(),
                user.getBio(),
                user.isOpenLibrary(),
                user.getPreferredHandoff(),
                user.getInstagramHandle(),
                user.isSharesInstagram(),
                user.getFeaturedAddressId(),
                user.getAccountStatus(),
                user.getDeletionRequestedAt());
    }
}