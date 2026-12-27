package com.shelfshare.backend.purge;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;

import com.shelfshare.backend.location.Location;
import com.shelfshare.backend.location.LocationRepository;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class ExpiredAccountPurgeTest extends AbstractIntegrationTest {

    @Autowired
    private PlatformTransactionManager txManager;
    @Autowired
    private LocationRepository locationRepository;

    @Test
    void removesExpiredAccountsAndKeepsFutureAndPermanentOnes() {
        User expired = userWithData("old");
        setExpiry(expired, LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1));
        User future = userWithData("new");
        setExpiry(future, LocalDateTime.now(ZoneOffset.UTC).plusHours(1));
        User permanent = userWithData("perm");
        long futureBefore = rowsOf(future);
        long permanentBefore = rowsOf(permanent);

        new AccountPurgeService(jdbc, txManager, 1).purgeExpiredDemoAccounts(Instant.now());

        assertThat(rowsOf(expired)).isZero();
        assertThat(rowsOf(future)).isEqualTo(futureBefore);
        assertThat(rowsOf(permanent)).isEqualTo(permanentBefore);
    }

    @Test
    void startupCleanupIsAbsentByDefault() {
        assertThat(context.getBeanNamesForType(StartupCleanup.class)).isEmpty();
    }

    private User userWithData(String prefix) {
        User owner = createUser(prefix);
        Shelf shelf = createShelf(owner, "Shelf");
        createBookOn(owner, shelf, "One");
        createBookOn(owner, shelf, "Two");
        Location address = locationRepository.save(
                new Location(owner, findCityByNameEn("Haifa"), null, null, null));
        jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", address.getId(), owner.getId());
        return owner;
    }

    private void setExpiry(User user, LocalDateTime utc) {
        jdbc.update("UPDATE users SET demo_expires_at = ? WHERE id = ?", utc, user.getId());
    }

    private long rowsOf(User user) {
        return jdbc.queryForObject("""
                SELECT (SELECT COUNT(*) FROM users WHERE id = ?)
                     + (SELECT COUNT(*) FROM books WHERE owner_id = ?)
                     + (SELECT COUNT(*) FROM shelves WHERE owner_id = ?)
                     + (SELECT COUNT(*) FROM book_shelf WHERE owner_id = ?)
                     + (SELECT COUNT(*) FROM pickup_addresses WHERE owner_id = ?)
                """, Long.class, user.getId(), user.getId(), user.getId(), user.getId(), user.getId());
    }
}