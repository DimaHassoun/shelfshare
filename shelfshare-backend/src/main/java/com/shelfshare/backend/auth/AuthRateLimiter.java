package com.shelfshare.backend.auth;

import java.time.Duration;

import org.springframework.stereotype.Component;

import com.shelfshare.backend.common.TooManyRequestsException;

/*
 * Rate limits of the anonymous endpoints and of password operations. Keys are never logged or returned.
 * Login: per client IP, and per email + IP (so one attacker cannot hammer one account from one address,
 * while a real owner on another address is not locked out: no account lockout).
 * Signup: per client IP.
 * Forgot password: per IP and per email (the email bucket is keyed on the INPUT, so a limited answer
 * is the same for known and unknown addresses and reveals nothing).
 * The client IP must come from request.getRemoteAddr(); never read X-Forwarded-For here.
 */
@Component
public class AuthRateLimiter {

    public static final int LOGIN_PER_ACCOUNT = 5; // per 15 minutes, per email + IP
    public static final int LOGIN_PER_IP = 30; // per 15 minutes
    public static final int SIGNUP_PER_IP = 5; // per hour
    public static final int DELETION_PASSWORD_PER_ACCOUNT = 5; // per 15 minutes, per logged-in user id
    public static final int FORGOT_PER_IP = 5; // per hour
    public static final int FORGOT_PER_EMAIL = 3; // per hour, whatever the IP
    public static final int RESET_PER_IP = 10; // per 15 minutes
    public static final int PASSWORD_CHANGE_PER_ACCOUNT = 5; // per 15 minutes, per logged-in user id
    public static final int DEMO_PER_IP = 3; // per hour

    private static final String UNKNOWN_IP = "unknown";

    private final TokenBucketLimiter loginPerIp = new TokenBucketLimiter(
            LOGIN_PER_IP, Duration.ofMinutes(15), System::nanoTime);
    private final TokenBucketLimiter loginPerAccount = new TokenBucketLimiter(
            LOGIN_PER_ACCOUNT, Duration.ofMinutes(15), System::nanoTime);
    private final TokenBucketLimiter signupPerIp = new TokenBucketLimiter(
            SIGNUP_PER_IP, Duration.ofHours(1), System::nanoTime);
    private final TokenBucketLimiter deletionPerAccount = new TokenBucketLimiter(
            DELETION_PASSWORD_PER_ACCOUNT, Duration.ofMinutes(15), System::nanoTime);
    private final TokenBucketLimiter forgotPerIp = new TokenBucketLimiter(
            FORGOT_PER_IP, Duration.ofHours(1), System::nanoTime);
    private final TokenBucketLimiter forgotPerEmail = new TokenBucketLimiter(
            FORGOT_PER_EMAIL, Duration.ofHours(1), System::nanoTime);
    private final TokenBucketLimiter resetPerIp = new TokenBucketLimiter(
            RESET_PER_IP, Duration.ofMinutes(15), System::nanoTime);
    private final TokenBucketLimiter passwordChangePerAccount = new TokenBucketLimiter(
            PASSWORD_CHANGE_PER_ACCOUNT, Duration.ofMinutes(15), System::nanoTime);
    private final TokenBucketLimiter demoPerIp = new TokenBucketLimiter(
            DEMO_PER_IP, Duration.ofHours(1), System::nanoTime);

    public void checkDemoAccount(String clientIp) {
        require(demoPerIp.tryAcquire(clientIp == null ? UNKNOWN_IP : clientIp));
    }

    /* email must be the normalized email of the request. */
    public void checkLogin(String clientIp, String email) {
        String ip = clientIp == null ? UNKNOWN_IP : clientIp;
        // IP first: a flood from one address must not create a bucket per invented
        // email.
        require(loginPerIp.tryAcquire(ip));
        require(loginPerAccount.tryAcquire(email + "|" + ip));
    }

    public void checkSignup(String clientIp) {
        require(signupPerIp.tryAcquire(clientIp == null ? UNKNOWN_IP : clientIp));
    }

    /*
     * The deletion request checks a password, so it can be used to guess it: limit
     * per user id (from the session).
     */
    public void checkDeletionPassword(String userId) {
        require(deletionPerAccount.tryAcquire(userId));
    }

    /* email must be the normalized email of the request. */
    public void checkForgotPassword(String clientIp, String email) {
        // IP first: a flood from one address must not create a bucket per invented
        // email.
        require(forgotPerIp.tryAcquire(clientIp == null ? UNKNOWN_IP : clientIp));
        require(forgotPerEmail.tryAcquire(email));
    }

    public void checkResetPassword(String clientIp) {
        require(resetPerIp.tryAcquire(clientIp == null ? UNKNOWN_IP : clientIp));
    }

    /*
     * Changing a password checks the current one, so it can be used to guess it:
     * limit per user id.
     */
    public void checkPasswordChange(String userId) {
        require(passwordChangePerAccount.tryAcquire(userId));
    }

    /* For tests: forget every bucket. */
    public void clear() {
        loginPerIp.clear();
        loginPerAccount.clear();
        signupPerIp.clear();
        deletionPerAccount.clear();
        forgotPerIp.clear();
        forgotPerEmail.clear();
        resetPerIp.clear();
        passwordChangePerAccount.clear();
        demoPerIp.clear();
    }

    private static void require(long retryAfterSeconds) {
        if (retryAfterSeconds > 0) {
            throw new TooManyRequestsException(retryAfterSeconds);
        }
    }
}