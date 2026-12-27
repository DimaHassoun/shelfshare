package com.shelfshare.backend.auth;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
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
    private static final DateTimeFormatter DEADLINE = DateTimeFormatter.ofPattern("d MMMM yyyy, HH:mm", Locale.ENGLISH)
            .withZone(ZoneId.of("Asia/Jerusalem"));

    private final UserService userService;
    private final EmailSender emailSender;
    private final String frontendBaseUrl;

    AccountNotificationListener(UserService userService, EmailSender emailSender,
            @Value("${app.frontend-base-url}") String frontendBaseUrl) {
        this.userService = userService;
        this.emailSender = emailSender;
        this.frontendBaseUrl = frontendBaseUrl;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onDeletionRequested(AccountDeletionRequested event) {
        try {
            userService.findEmailById(event.userId()).ifPresent(email -> emailSender.send(new EmailMessage(
                    email,
                    "Your ShelfShare account is scheduled for deletion",
                    "Your account is hidden now. You can restore it until "
                            + DEADLINE.format(event.deletionDate()) + " (Israel time). "
                            + "After that it will be permanently deleted.\n\n"
                            + "To keep it, log in before then and choose \"Cancel deletion\".\n"
                            + "If you didn't request this, log in immediately, cancel the deletion, and change your password using either the \"Forgot Password\" option or the password change option in your Profile Settings.")));
        } catch (RuntimeException e) {
            // The account change is already committed: a failed email must not undo it.
            log.warn("Deletion notice for account {} failed ({})", event.userId(), e.getClass().getSimpleName());
        }
    }

    /*
     * The token goes into the link fragment (#): it never reaches server logs or
     * Referer headers.
     */
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPasswordResetRequested(PasswordResetRequested event) {
        try {
            userService.findEmailById(event.userId()).ifPresent(email -> emailSender.send(new EmailMessage(
                    email,
                    "Reset your ShelfShare password",
                    "We received a request to reset your password.\n\n"
                            + "Open this link within " + PasswordService.TOKEN_LIFETIME.toMinutes() + " minutes:\n"
                            + frontendBaseUrl + "/reset-password#token=" + event.token() + "\n\n"
                            + "If this was not you, ignore this email: your password stays the same.")));
        } catch (RuntimeException e) {
            log.warn("Reset email for account {} failed ({})", event.userId(), e.getClass().getSimpleName());
        }
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPasswordChanged(PasswordChanged event) {
        try {
            userService.findEmailById(event.userId()).ifPresent(email -> emailSender.send(new EmailMessage(
                    email,
                    "Your ShelfShare password was changed",
                    "Your password was just changed and every open session was signed out.\n\n"
                            + "If this was not you, use \"Forgot password\" on the login page right now.")));
        } catch (RuntimeException e) {
            log.warn("Password change notice for account {} failed ({})", event.userId(),
                    e.getClass().getSimpleName());
        }
    }
}