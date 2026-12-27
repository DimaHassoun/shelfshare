package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.shelfshare.backend.support.AbstractIntegrationTest;

class DemoAccountAbsentTest extends AbstractIntegrationTest {

    @Test
    void outsideDemoModeTheCallFailsAndCreatesNothing() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        Long before = jdbc.queryForObject("SELECT COUNT(*) FROM users", Long.class);

        // No CSRF token
        mvc.perform(post("/api/demo/accounts"))
                .andExpect(status().isForbidden());

        // Valid CSRF token
        mvc.perform(post("/api/demo/accounts").with(cookieCsrf()))
                .andExpect(status().isNotFound());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users", Long.class)).isEqualTo(before);
    }
}