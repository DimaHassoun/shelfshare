package com.shelfshare.backend.purge;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;

import com.shelfshare.backend.support.AbstractIntegrationTest;

@ActiveProfiles("demo")
class StartupCleanupDemoTest extends AbstractIntegrationTest {

    @Test
    void startupCleanupExistsInDemoMode() {
        assertThat(context.getBeanNamesForType(StartupCleanup.class)).hasSize(1);
    }
}