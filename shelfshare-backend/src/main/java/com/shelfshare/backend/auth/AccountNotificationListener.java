package com.shelfshare.backend.auth;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.shelfshare.backend.mail.EmailMessage;
import com.shelfshare.backend.mail.EmailSender;
import com.shelfshare.backend.user.AccountDeletionRequested;
import com.shelfshare.backend.user.UserService;

@Component
class AccountNotificationListener {
    private static final Logger log = LoggerFactory.getLogger(AccountNotificationListener.class);
    private static final DateTimeFormatter DATE =
            DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH).withZone(ZoneId.of("Asia/Jerusalem"));

    private final UserService userService;
    private final EmailSender emailSender;

    AccountNotificationListener(UserService userService, EmailSender emailSender) {
        this.userService = userService;
        this.emailSender = emailSender;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onDeletionRequested(AccountDeletionRequested event) {
        try {
            userService.findEmailById(event.userId()).ifPresent(email -> emailSender.send(new EmailMessage(
                    email,
                    "Your ShelfShare account is scheduled for deletion",
                    "Your account is hidden now and will be permanently deleted on "
                            + DATE.format(event.deletionDate()) + ".\n\n"
                            + "To keep it, log in before that date and choose \"Cancel deletion\".\n"
                            + "If this was not you, log in now to cancel it and change your password.")));
        } catch (RuntimeException e) {
            // The account change is already committed: a failed email must not undo it.
            log.warn("Deletion notice for account {} failed ({})", event.userId(), e.getClass().getSimpleName());
        }
    }
}