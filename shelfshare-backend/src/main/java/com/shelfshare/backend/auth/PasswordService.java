package com.shelfshare.backend.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.InvalidRequestException;
import com.shelfshare.backend.common.WrongPasswordException;
import com.shelfshare.backend.user.LoginAccount;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

/*
 * Forgot password, reset and change. Not @Transactional on purpose: Argon2 is slow and must not hold a
 * connection or a row lock. The short transactions use a TransactionTemplate (a self-call would skip the proxy).
 *
 * Lock order (one global order, user row first): user row, then the token row. requestReset and reset follow
 * it, so they can never deadlock each other. reset() reads the token WITHOUT a lock only to learn the user id.
 */
@Service
public class PasswordService {

    static final String MSG_BAD_TOKEN = "This reset link is invalid or has expired";
    static final Duration TOKEN_LIFETIME = Duration.ofMinutes(30);

    private final UserService userService;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthRateLimiter rateLimiter;
    private final HashingGate hashingGate;
    private final CurrentUser currentUser;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final TransactionTemplate tx;

    public PasswordService(UserService userService, PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder, AuthRateLimiter rateLimiter, HashingGate hashingGate,
            CurrentUser currentUser, ApplicationEventPublisher events, Clock clock,
            PlatformTransactionManager transactionManager) {
        this.userService = userService;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.hashingGate = hashingGate;
        this.currentUser = currentUser;
        this.events = events;
        this.clock = clock;
        this.tx = new TransactionTemplate(transactionManager);
    }

    /*
     * Always completes normally for a well-formed request, whether the email exists
     * or not.
     * The mail is sent after commit and asynchronously, so a known and an unknown
     * address answer alike.
     */
    public void requestReset(String email, String clientIp) {
        rateLimiter.checkForgotPassword(clientIp, email);

        tx.executeWithoutResult(status -> userService.findLoginAccountByEmail(email).ifPresent(account -> {
            userService.getByIdForUpdate(account.id()); // lock the user row first
            String token = ResetTokens.newToken();
            Instant now = Instant.now(clock);
            tokenRepository.deleteAllForUser(account.id()); // one active token only
            tokenRepository.save(new PasswordResetToken(
                    ResetTokens.sha256Hex(token), account.id(), now.plus(TOKEN_LIFETIME), now));
            events.publishEvent(new PasswordResetRequested(account.id(), token));
        }));
    }

    /*
     * One generic 400 (MSG_BAD_TOKEN) for an unknown, expired or already used
     * token.
     */
    public void reset(String token, String newPassword, String clientIp) {
        rateLimiter.checkResetPassword(clientIp);
        String tokenHash = ResetTokens.sha256Hex(token);

        // Cheap rejection first: a garbage token must never make us run Argon2.
        if (!tokenRepository.existsByTokenHashAndExpiresAtAfter(tokenHash, Instant.now(clock))) {
            throw badToken();
        }
        String newPasswordHash = hashingGate.run(() -> passwordEncoder.encode(newPassword));

        tx.executeWithoutResult(status -> {
            String userId = tokenRepository.findUserIdByTokenHash(tokenHash).orElseThrow(PasswordService::badToken);
            User user = userService.getByIdForUpdate(userId); // 1) user row
            PasswordResetToken stored = tokenRepository.findByTokenHashForUpdate(tokenHash) // 2) token row, re-checked
                    .filter(t -> t.getExpiresAt().isAfter(Instant.now(clock)))
                    .orElseThrow(PasswordService::badToken);
            userService.replacePasswordHash(user, newPasswordHash);
            tokenRepository.delete(stored); // single use, same transaction
            events.publishEvent(new PasswordChanged(userId));
        });
    }

    /*
     * The current password is verified outside the transaction (slow). A concurrent
     * reset in that short
     * window is harmless: the user knew the old password and chose the new one.
     */
    public void change(String currentPassword, String newPassword) {
        String userId = currentUser.id();
        rateLimiter.checkPasswordChange(userId);

        // An account without credentials fails like a wrong password: one identical
        // answer.
        LoginAccount account = userService.findLoginAccountById(userId)
                .orElseThrow(WrongPasswordException::new);
        boolean matches = hashingGate.run(() -> passwordEncoder.matches(currentPassword, account.passwordHash()));
        if (!matches) {
            throw new WrongPasswordException();
        }
        String newPasswordHash = hashingGate.run(() -> passwordEncoder.encode(newPassword));

        tx.executeWithoutResult(status -> {
            User user = userService.getByIdForUpdate();
            userService.replacePasswordHash(user, newPasswordHash);
            tokenRepository.deleteAllForUser(userId); // flushes the user update first; a pending reset link must not outlive a password change
            events.publishEvent(new PasswordChanged(userId));
        });
    }

    private static InvalidRequestException badToken() {
        return new InvalidRequestException(MSG_BAD_TOKEN);
    }
}