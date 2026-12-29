package com.shelfshare.backend.auth;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import com.shelfshare.backend.purge.ExpiredAccountCleanup;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.config.AppProperties;
import com.shelfshare.backend.demo.SampleLibrary;
import com.shelfshare.backend.user.User;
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
    private final SampleLibrary sampleLibrary;
    private final TransactionTemplate tx;
    private final ExpiredAccountCleanup cleanup;

    DemoAccountService(UserService userService, PasswordEncoder passwordEncoder, AuthRateLimiter rateLimiter,
            HashingGate hashingGate, AppProperties props, SampleLibrary sampleLibrary,
            ExpiredAccountCleanup cleanup, PlatformTransactionManager transactionManager) {
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.hashingGate = hashingGate;
        this.props = props;
        this.sampleLibrary = sampleLibrary;
        this.cleanup = cleanup;
        this.tx = new TransactionTemplate(transactionManager);
    }

    DemoCredentials create(String clientIp) {
        rateLimiter.checkDemoAccount(clientIp);
        if (userService.countLiveExpiringAccounts() >= props.demo().maxLiveAccounts()) {
            throw new ConflictException(MSG_DEMO_FULL, ErrorCodes.DEMO_FULL);
        }
        String password = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes(18));
        String hash = hashingGate.run(() -> passwordEncoder.encode(password)); // slow: outside the transaction

        String username = "demo_" + HexFormat.of().formatHex(randomBytes(8));
        String email = username + "@example.invalid";
        // All or nothing: the account and its samples.
        tx.executeWithoutResult(status -> {
            User user = userService.createDemoAccount(username, email, hash);
            sampleLibrary.addFor(user.getId());
        });
        cleanup.runInBackground();
        return new DemoCredentials(email, password);
    }

    private static byte[] randomBytes(int length) {
        byte[] data = new byte[length];
        RANDOM.nextBytes(data);
        return data;
    }
}