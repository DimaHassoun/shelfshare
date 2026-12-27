package com.shelfshare.backend.purge;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.cleanup.on-startup", havingValue = "true")
class StartupCleanup {

    private final ExpiredAccountCleanup cleanup;

    StartupCleanup(ExpiredAccountCleanup cleanup) {
        this.cleanup = cleanup;
    }

    @EventListener(ApplicationReadyEvent.class)
    void onReady() {
        cleanup.runInBackground();
    }
}