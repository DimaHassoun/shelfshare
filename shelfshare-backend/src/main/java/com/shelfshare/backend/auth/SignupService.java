package com.shelfshare.backend.auth;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

/*
 * Coordinates signup protections and account creation without keeping the database
 * transaction open while Argon2 hashes or while the hashing gate waits.
 */
@Service
public class SignupService {

    static final String MSG_USERNAME_RESERVED = "This username is not allowed";

    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final AuthRateLimiter rateLimiter;
    private final HashingGate hashingGate;

    /* Wires account persistence, password hashing, rate limiting, and concurrency control. */
    public SignupService(UserService userService, PasswordEncoder passwordEncoder,
            AuthRateLimiter rateLimiter, HashingGate hashingGate) {
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.hashingGate = hashingGate;
    }

    /*
     * Not @Transactional on purpose: hashing takes a long time on purpose and must not hold a
     * database connection. Order: rate limit first, then cheap rejections, then the hash behind
     * the hashing gate, so an attacker cannot make us hash for nothing or hash too many at once.
     * clientIp comes from request.getRemoteAddr() (see AuthRateLimiter).
     */
    public SignupResponse signup(SignupRequest request, String clientIp) {
        rateLimiter.checkSignup(clientIp);

        if (ReservedUsernames.contains(request.username())) {
            throw new ConflictException(MSG_USERNAME_RESERVED, ErrorCodes.USERNAME_RESERVED);
        }
        userService.assertCredentialsAvailable(request.username(), request.email());

        String hash = hashingGate.run(() -> passwordEncoder.encode(request.password()));

        User created = userService.createAccount(request.username(), request.email(), hash,
                request.firstName(), request.lastName());
        return SignupResponse.from(created);
    }
}