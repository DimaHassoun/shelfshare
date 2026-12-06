package com.shelfshare.backend.auth;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Service
public class SignupService {

    static final String MSG_USERNAME_RESERVED = "This username is not allowed";

    private final UserService userService;
    private final PasswordEncoder passwordEncoder;

    public SignupService(UserService userService, PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
    }

    /*
     * Not @Transactional on purpose: hashing takes a long time on purpose and must not hold a
     * database connection. Cheap rejections come first, so an attacker cannot make us hash for nothing.
     * Signup has no rate limit until 11b (SEC-55).
     */
    public SignupResponse signup(SignupRequest request) {
        if (ReservedUsernames.contains(request.username())) {
            throw new ConflictException(MSG_USERNAME_RESERVED, ErrorCodes.USERNAME_RESERVED);
        }
        userService.assertCredentialsAvailable(request.username(), request.email());

        String hash = passwordEncoder.encode(request.password());

        User created = userService.createAccount(request.username(), request.email(), hash,
                request.firstName(), request.lastName());
        return SignupResponse.from(created);
    }
}