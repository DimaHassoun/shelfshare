package com.shelfshare.backend.auth;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.LongSupplier;

/*
 * Token bucket per key. A bucket starts full (capacity tokens) and gets one token back every
 * window/capacity. A request spends one token; with no token left the caller learns how many
 * seconds to wait. All changes of one bucket happen inside ConcurrentHashMap.compute, which is
 * atomic per key.
 * Idle buckets (full again) are removed at most once a minute, so the map cannot grow forever.
 * In-memory only: with several server instances each one has its own buckets.
 */
final class TokenBucketLimiter {

    private static final long PURGE_INTERVAL_NANOS = TimeUnit.MINUTES.toNanos(1);

    private final int capacity;
    private final long nanosPerToken;
    private final LongSupplier clock;
    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AtomicLong nextPurgeAt;

    /*
     * Initializes independent full buckets for future keys. The window and
     * capacity determine how quickly one token becomes available again.
     */
    TokenBucketLimiter(int capacity, Duration window, LongSupplier clock) {
        this.capacity = capacity;
        this.nanosPerToken = window.toNanos() / capacity;
        this.clock = clock;
        this.nextPurgeAt = new AtomicLong(clock.getAsLong() + PURGE_INTERVAL_NANOS);
    }

    /* Returns 0 when the request is allowed, otherwise the number of seconds to wait (at least 1). */
    long tryAcquire(String key) {
        long now = clock.getAsLong();
        long[] retryAfterSeconds = new long[1];
        buckets.compute(key, (k, existing) -> {
            Bucket bucket = existing == null ? new Bucket(capacity, now) : existing;
            bucket.refill(now, capacity, nanosPerToken);
            if (bucket.tokens >= 1.0) {
                bucket.tokens -= 1.0;
            } else {
                long missingNanos = (long) Math.ceil((1.0 - bucket.tokens) * nanosPerToken);
                retryAfterSeconds[0] = Math.max(1L, (missingNanos + 999_999_999L) / 1_000_000_000L);
            }
            return bucket;
        });
        purgeIfDue(now);
        return retryAfterSeconds[0];
    }

    /* Removes every per-key bucket, primarily as a test reset hook. */
    void clear() {
        buckets.clear();
    }

    /* Reports the current number of tracked key buckets. */
    int size() {
        return buckets.size();
    }

    /*
     * Runs opportunistically after acquisitions. Only one thread schedules the
     * purge; full buckets are removed so idle keys do not grow the map forever.
     */
    private void purgeIfDue(long now) {
        long due = nextPurgeAt.get();
        if (now - due < 0 || !nextPurgeAt.compareAndSet(due, now + PURGE_INTERVAL_NANOS)) {
            return;
        }
        for (String key : buckets.keySet()) {
            buckets.computeIfPresent(key, (k, bucket) -> bucket.isFull(now, capacity, nanosPerToken) ? null : bucket);
        }
    }

    private static final class Bucket {
        double tokens;
        long lastRefill;

        /* Starts a bucket at capacity and timestamps the initial state for later refill. */
        Bucket(int capacity, long now) {
            this.tokens = capacity;
            this.lastRefill = now;
        }

        /* Adds elapsed-time tokens and caps them at the bucket capacity. */
        void refill(long now, int capacity, long nanosPerToken) {
            long elapsed = now - lastRefill;
            if (elapsed > 0) {
                tokens = Math.min(capacity, tokens + (double) elapsed / nanosPerToken);
                lastRefill = now;
            }
        }

        /* Refill is also used during purge so a full idle bucket can be removed safely. */
        boolean isFull(long now, int capacity, long nanosPerToken) {
            refill(now, capacity, nanosPerToken);
            return tokens >= capacity;
        }
    }
}