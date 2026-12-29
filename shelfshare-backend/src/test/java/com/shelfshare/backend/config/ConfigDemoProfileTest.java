package com.shelfshare.backend.config;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;

import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

@ActiveProfiles("demo")
class ConfigDemoProfileTest extends AbstractIntegrationTest {

    @Test
    void demoProfileReportsDemoModeAndTwoHours() throws Exception {
        mvc.perform(get("/api/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demoMode").value(true))
                .andExpect(jsonPath("$.deletionGraceHours").value(2));
    }

    @Test
    void cancellingADeletionRequestedThreeHoursAgoGives409() throws Exception {
        User user = createUser("demo");
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = ? WHERE id = ?",
                LocalDateTime.ofInstant(Instant.now().minus(Duration.ofHours(3)), ZoneOffset.UTC), user.getId());
        currentUser.set(user.getId());

        mvc.perform(delete("/api/users/me/deletion-request"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(ErrorCodes.DELETION_ALREADY_DUE));
    }
}