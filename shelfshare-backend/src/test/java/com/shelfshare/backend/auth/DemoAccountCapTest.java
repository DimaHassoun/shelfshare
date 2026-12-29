package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

@ActiveProfiles("demo")
@TestPropertySource(properties = "app.demo.max-live-accounts=1")
class DemoAccountCapTest extends AbstractIntegrationTest {

    @Test
    void theCapRefusesAndCreatesNoRow() throws Exception {
        User live = createUser("cap");
        jdbc.update("UPDATE users SET demo_expires_at = ? WHERE id = ?",
                LocalDateTime.now(ZoneOffset.UTC).plusHours(1), live.getId());
        Long before = jdbc.queryForObject("SELECT COUNT(*) FROM users", Long.class);

        mvc.perform(post("/api/demo/accounts"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(ErrorCodes.DEMO_FULL));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users", Long.class)).isEqualTo(before);
    }
}