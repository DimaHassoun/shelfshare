package com.shelfshare.backend.auth;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.config.AppProperties;
import com.shelfshare.backend.user.UserService;

/* Not @Transactional: Argon2 must not hold a database connection. */
@Service
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
class DemoAccountService {

    static final String MSG_DEMO_FULL = "The demo is full, please try again later";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final AuthRateLimiter rateLimiter;
    private final HashingGate hashingGate;
    private final AppProperties props;

    DemoAccountService(UserService userService, PasswordEncoder passwordEncoder, AuthRateLimiter rateLimiter,
            HashingGate hashingGate, AppProperties props) {
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.hashingGate = hashingGate;
        this.props = props;
    }

    DemoCredentials create(String clientIp) {
        rateLimiter.checkDemoAccount(clientIp);
        if (userService.countLiveExpiringAccounts() >= props.demo().maxLiveAccounts()) {
            throw new ConflictException(MSG_DEMO_FULL, ErrorCodes.DEMO_FULL);
        }
        String password = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes(18));
        String hash = hashingGate.run(() -> passwordEncoder.encode(password));

        String username = "demo_" + HexFormat.of().formatHex(randomBytes(8));
        String email = username + "@example.invalid";
        userService.createDemoAccount(username, email, hash);
        return new DemoCredentials(email, password);
    }

    private static byte[] randomBytes(int length) {
        byte[] data = new byte[length];
        RANDOM.nextBytes(data);
        return data;
    }
}