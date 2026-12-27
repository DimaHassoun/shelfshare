package com.shelfshare.backend.auth;

import java.time.Clock;
import java.time.Instant;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.WrongPasswordException;
import com.shelfshare.backend.user.LoginAccount;
import com.shelfshare.backend.user.MyUserResponse;
import com.shelfshare.backend.user.UserService;
import com.shelfshare.backend.config.AppProperties;

/*
 * Not @Transactional on purpose: the password check is slow (Argon2) and must not hold a connection.
 * Order: rate limit first, then the hash check behind the hashing gate, then the short transaction
 * inside UserService. This endpoint can be used to guess passwords, so it has its own limit per user.
 */
@Service
public class AccountDeletionService {

    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final AuthRateLimiter rateLimiter;
    private final HashingGate hashingGate;
    private final CurrentUser currentUser;
    private final Clock clock;
    private final AppProperties props;

    public AccountDeletionService(UserService userService, PasswordEncoder passwordEncoder,
            AuthRateLimiter rateLimiter, HashingGate hashingGate, CurrentUser currentUser, Clock clock,
            AppProperties props) {
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.hashingGate = hashingGate;
        this.currentUser = currentUser;
        this.clock = clock;
        this.props = props;
    }

    /* Starts the grace period after the current password was confirmed. */
    public MyUserResponse requestDeletion(String password) {
        String userId = currentUser.id();
        rateLimiter.checkDeletionPassword(userId);

        // An account without credentials fails like a wrong password: one identical
        // answer.
        LoginAccount account = userService.findLoginAccountById(userId)
                .orElseThrow(WrongPasswordException::new);
        boolean matches = hashingGate.run(() -> passwordEncoder.matches(password, account.passwordHash()));
        if (!matches) {
            throw new WrongPasswordException();
        }
        return userService.requestDeletion(Instant.now(clock));
    }

    /*
     * Cancels the request. No password: the session is enough, and cancelling only
     * restores the account.
     */
    public MyUserResponse cancelDeletion() {
        Instant cutoff = Instant.now(clock).minus(props.deletion().gracePeriod());
        return userService.cancelDeletion(cutoff);
    }
}