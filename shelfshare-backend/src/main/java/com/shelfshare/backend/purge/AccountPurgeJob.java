package com.shelfshare.backend.purge;

import java.time.Clock;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.shelfshare.backend.config.AppProperties;
import com.shelfshare.backend.user.UserService;

/* Daily trigger. Switch it off with app.purge.enabled=false (tests call the service directly). */
@Component
@EnableScheduling
@ConditionalOnProperty(name = "app.purge.enabled", havingValue = "true", matchIfMissing = true)
public class AccountPurgeJob {

    private static final Logger log = LoggerFactory.getLogger(AccountPurgeJob.class);

    private final AccountPurgeService purgeService;
    private final Clock clock;
    private final AppProperties props;

    public AccountPurgeJob(AccountPurgeService purgeService, Clock clock, AppProperties props) {
        this.purgeService = purgeService;
        this.clock = clock;
        this.props = props;
    }

    @Scheduled(cron = "${app.purge.cron:0 0 3 * * *}", zone = "${app.purge.zone:Asia/Jerusalem}")
    public void run() {
        Instant now = Instant.now(clock);
        int purged = purgeService.purgeExpired(now.minus(props.deletion().gracePeriod()));
        log.info("Account purge finished: {} accounts removed", purged);
        try {
            int expired = purgeService.purgeExpiredDemoAccounts(now);
            log.info("Expired demo accounts removed: {}", expired);
        } catch (RuntimeException e) {
            log.warn("Expired demo account cleanup failed ({})", e.getClass().getSimpleName());
        }
        try {
            int tokens = purgeService.purgeExpiredResetTokens(now);
            log.info("Expired reset tokens removed: {}", tokens);
        } catch (RuntimeException e) {
            // A failure here must not affect the account purge above; the next run tries
            // again.
            log.warn("Reset token cleanup failed ({})", e.getClass().getSimpleName());
        }
    }
}