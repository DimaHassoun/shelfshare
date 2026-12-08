package com.shelfshare.backend.auth;

import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.shelfshare.backend.common.ServerBusyException;

/*
 * Caps how many password hashes run at the same time. One Argon2id hash holds 64 MiB, so
 * 4 permits = about 256 MiB. A request that cannot get a permit within the wait time fails with
 * ServerBusyException (503 + Retry-After), the same busy answer as a database lock timeout.
 */
@Component
class HashingGate {

    private final Semaphore permits;
    private final long waitMillis;

    /*
     * Creates a fair permit semaphore and the maximum time a caller may wait
     * before the hashing operation is rejected as busy.
     */
    HashingGate(@Value("${app.hashing.max-concurrent:4}") int maxConcurrent,
            @Value("${app.hashing.wait-millis:2000}") long waitMillis) {
        this.permits = new Semaphore(maxConcurrent, true);
        this.waitMillis = waitMillis;
    }

    /*
     * Executes work while holding one permit. Interrupted waiters retain the
     * interrupt status and return the standard busy response.
     */
    <T> T run(Supplier<T> work) {
        boolean acquired;
        try {
            acquired = permits.tryAcquire(waitMillis, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ServerBusyException();
        }
        if (!acquired) {
            throw new ServerBusyException();
        }
        try {
            return work.get();
        } finally {
            permits.release();
        }
    }

    /* Visible for tests: lets a test hold every permit (lock-holder pattern). */
    Semaphore permits() {
        return permits;
    }
}
