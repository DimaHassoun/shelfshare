package com.shelfshare.backend.claim;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.shelfshare.backend.location.PublicLocationResponse;
import com.shelfshare.backend.location.LocationService;
import com.shelfshare.backend.mail.EmailMessage;
import com.shelfshare.backend.mail.EmailSender;
import com.shelfshare.backend.user.HandoffMethod;
import com.shelfshare.backend.user.PublicUserResponse;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Component
class ClaimNotificationListener {
    private static final Logger log = LoggerFactory.getLogger(ClaimNotificationListener.class);

    private final UserService userService;
    private final LocationService locationService;
    private final EmailSender emailSender;

    ClaimNotificationListener(UserService userService, LocationService locationService, EmailSender emailSender) {
        this.userService = userService;
        this.locationService = locationService;
        this.emailSender = emailSender;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onClaimAccepted(ClaimAccepted event) {
        try {
            userService.findEmailById(event.requesterId()).ifPresent(email -> {
                User owner = userService.getById(event.ownerId());
                PublicLocationResponse city = owner.getFeaturedAddressId() == null
                        ? null
                        : locationService.findPublicLocationById(owner.getFeaturedAddressId()).orElse(null);
                PublicUserResponse publicOwner = PublicUserResponse.from(
                        owner,
                        city == null ? null : city.nameEn(),
                        city == null ? null : city.nameHe());

                StringBuilder body = new StringBuilder();
                body.append("Your request was accepted for \"").append(event.title())
                        .append("\" by ").append(event.author()).append(".\n\n");
                body.append("Owner: ").append(publicOwner.username()).append("\n");
                if (publicOwner.preferredHandoff() != null) {
                    body.append("Handoff preference: ")
                            .append(readableHandoff(publicOwner.preferredHandoff())).append("\n");
                }
                if (publicOwner.instagramHandle() != null) {
                    body.append("Instagram: ").append(publicOwner.instagramHandle()).append("\n");
                }
                if (publicOwner.cityNameEn() != null) {
                    body.append("City: ").append(publicOwner.cityNameEn());
                    if (publicOwner.cityNameHe() != null) {
                        body.append(" / ").append(publicOwner.cityNameHe());
                    }
                    body.append("\n");
                }

                emailSender.send(new EmailMessage(
                        email,
                        "Your book request was accepted",
                        body.toString()));
            });
        } catch (RuntimeException e) {
            log.warn("Claim acceptance notice for requester {} failed ({})",
                    event.requesterId(), e.getClass().getSimpleName());
        }
    }

    private static String readableHandoff(HandoffMethod handoff) {
        return switch (handoff) {
            case NO_PREFERENCE -> "No preference";
            case MEET_NEARBY -> "Meet nearby";
            case PICKUP_FROM_MY_LIBRARY -> "Pick up from my library";
            case MESSAGE_ME_FIRST -> "Message me first";
        };
    }
}
