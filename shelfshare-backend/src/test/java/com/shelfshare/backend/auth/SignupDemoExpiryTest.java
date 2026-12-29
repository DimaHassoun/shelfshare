package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import com.shelfshare.backend.support.AbstractIntegrationTest;

@ActiveProfiles("demo")
class SignupDemoExpiryTest extends AbstractIntegrationTest {

    @Test
    void demoSignupStoresAnExpiryAboutTwentyFourHoursFromNow() throws Exception {
        String username = "exp_" + newId().substring(0, 8);
        String json = """
                {"username":"%s","email":"%s@example.com","password":"purple hamster eats cheese",
                 "firstName":"Demo","lastName":"Tester"}
                """.formatted(username, username);
        Instant before = Instant.now();

        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated());

        Instant after = Instant.now();
        LocalDateTime stored = jdbc.queryForObject(
                "SELECT demo_expires_at FROM users WHERE username = ?", LocalDateTime.class, username);
        Duration lifetime = Duration.ofHours(24);
        // 1 ms slack: the column keeps microseconds only.
        assertThat(stored.toInstant(ZoneOffset.UTC))
                .isBetween(before.plus(lifetime).minusMillis(1), after.plus(lifetime).plusMillis(1));
    }
}