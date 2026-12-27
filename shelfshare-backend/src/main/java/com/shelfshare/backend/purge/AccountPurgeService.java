package com.shelfshare.backend.purge;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/*
 * Deletes accounts that are due (deletion grace period over, or demo lifetime over),
 * in an explicit order, in small transactions.
 * Order per account: books (their links and genres go with them through ON DELETE CASCADE),
 * shelves, addresses, then the user row.
 * Every chunk starts with a lock on the user row and re-checks that it is still due AFTER the lock,
 * so a cancel that won the lock first stops the purge. After partial progress the next run resumes.
 * TransactionTemplate is used because a @Transactional self-call would skip the proxy.
 * Images do not exist yet (SEC-40): when they do, this purge must delete their files too.
 */
@Service
public class AccountPurgeService {

    private static final Logger log = LoggerFactory.getLogger(AccountPurgeService.class);
    private static final int USERS_PER_RUN = 100;

    /* SQL fragments are constants, never input (SEC-22). Each takes one UTC time. */
    private enum Due {
        DELETION("account_status = 'PENDING_DELETION' AND deletion_requested_at <= ?", "deletion_requested_at"),
        DEMO("demo_expires_at <= ?", "demo_expires_at"); // NULL never matches: permanent accounts are safe

        private final String condition;
        private final String orderColumn;

        Due(String condition, String orderColumn) {
            this.condition = condition;
            this.orderColumn = orderColumn;
        }
    }

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final int chunkSize;

    public AccountPurgeService(JdbcTemplate jdbc, PlatformTransactionManager transactionManager,
            @Value("${app.purge.chunk-size:200}") int chunkSize) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(transactionManager);
        this.chunkSize = chunkSize;
    }

    /* Accounts whose deletion was requested at or before the cutoff. Returns how many are gone. */
    public int purgeExpired(Instant cutoff) {
        return purge(Due.DELETION, cutoff);
    }

    /* Accounts whose demo lifetime ended at or before "now". Returns how many are gone. */
    public int purgeExpiredDemoAccounts(Instant now) {
        return purge(Due.DEMO, now);
    }

    private int purge(Due due, Instant limit) {
        List<String> ids = jdbc.queryForList(
                "SELECT id FROM users WHERE " + due.condition
                        + " ORDER BY " + due.orderColumn + ", id LIMIT ?",
                String.class, utc(limit), USERS_PER_RUN);

        int purged = 0;
        for (String id : ids) {
            // Only the account id is logged (SEC-57).
            log.info("Purge of account {} started", id);
            try {
                while (purgeChunk(id, due, limit)) {
                    // more rows left: next chunk
                }
                Long left = jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE id = ?", Long.class, id);
                if (left != null && left == 0) {
                    purged++;
                    log.info("Purge of account {} succeeded", id);
                } else {
                    log.info("Purge of account {} stopped: the account is no longer due", id);
                }
            } catch (RuntimeException e) {
                // One failing account must not stop the others. The next run tries again.
                log.warn("Purge of account {} failed ({})", id, e.getClass().getSimpleName());
            }
        }
        return purged;
    }

    /*
     * Deletes password reset tokens that expired before "now", in chunks of chunkSize rows.
     * Each DELETE is its own short transaction (autocommit). Returns how many rows were removed.
     */
    public int purgeExpiredResetTokens(Instant now) {
        int total = 0;
        int deleted;
        do {
            deleted = jdbc.update("DELETE FROM password_reset_tokens WHERE expires_at < ? LIMIT ?",
                    utc(now), chunkSize);
            total += deleted;
        } while (deleted == chunkSize);
        return total;
    }

    /* One transaction. Returns true when more work is left for this account. */
    private boolean purgeChunk(String userId, Due due, Instant limit) {
        Boolean more = tx.execute(status -> {
            List<String> locked = jdbc.queryForList(
                    "SELECT id FROM users WHERE id = ? AND " + due.condition + " FOR UPDATE",
                    String.class, userId, utc(limit));
            if (locked.isEmpty()) {
                return false; // cancelled, already gone, or not due
            }
            if (jdbc.update("DELETE FROM books WHERE owner_id = ? LIMIT ?", userId, chunkSize) > 0) {
                return true;
            }
            if (jdbc.update("DELETE FROM shelves WHERE owner_id = ? LIMIT ?", userId, chunkSize) > 0) {
                return true;
            }
            jdbc.update("UPDATE users SET featured_address_id = NULL WHERE id = ?", userId);
            jdbc.update("DELETE FROM pickup_addresses WHERE owner_id = ?", userId);
            jdbc.update("DELETE FROM users WHERE id = ?", userId);
            return false;
        });
        return Boolean.TRUE.equals(more);
    }

    /* Stored values are UTC wall-clock times: bind them as LocalDateTime. */
    private static LocalDateTime utc(Instant instant) {
        return LocalDateTime.ofInstant(instant, ZoneOffset.UTC);
    }
}