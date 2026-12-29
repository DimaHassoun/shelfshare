package com.shelfshare.backend.purge;

import java.time.Clock;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import com.shelfshare.backend.config.AppProperties;

/* Best-effort cleanup outside the daily job. The caller never waits for it. */
@Service
public class ExpiredAccountCleanup {

    private static final Logger log = LoggerFactory.getLogger(ExpiredAccountCleanup.class);

    private final AccountPurgeService purgeService;
    private final Clock clock;
    private final AppProperties props;

    public ExpiredAccountCleanup(AccountPurgeService purgeService, Clock clock, AppProperties props) {
        this.purgeService = purgeService;
        this.clock = clock;
        this.props = props;
    }

    @Async
    public void runInBackground() {
        try {
            Instant now = Instant.now(clock);
            int expired = purgeService.purgeExpiredDemoAccounts(now);
            int deleted = purgeService.purgeExpired(now.minus(props.deletion().gracePeriod()));
            log.info("Cleanup finished: {} expired and {} deleted accounts removed", expired, deleted);
        } catch (RuntimeException e) {
            log.warn("Cleanup failed ({})", e.getClass().getSimpleName());
        }
    }
}