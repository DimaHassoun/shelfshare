package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.support.AbstractIntegrationTest;

@ActiveProfiles("demo")
class DemoAccountTest extends AbstractIntegrationTest {

    @BeforeEach
    void useRealSecurityChain() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void returnedCredentialsLogInAndExpiryEndsBothSessionAndLogin() throws Exception {
        String body = createDemoAccount().andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String email = JsonPath.read(body, "$.email");
        String password = JsonPath.read(body, "$.password");
        assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM users WHERE email = ? AND is_open_library = FALSE AND demo_expires_at IS NOT NULL",
                Integer.class, email)).isEqualTo(1);
        currentUser.set(jdbc.queryForObject("SELECT id FROM users WHERE email = ?", String.class, email));

        MockHttpSession session = new MockHttpSession();
        login(session, email, password).andExpect(status().isOk());
        mvc.perform(get("/api/shelves").session(session)).andExpect(status().isOk());

        jdbc.update("UPDATE users SET demo_expires_at = ? WHERE email = ?",
                LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1), email);

        mvc.perform(get("/api/shelves").session(session)).andExpect(status().isUnauthorized());
        login(new MockHttpSession(), email, password).andExpect(status().isUnauthorized());
    }

    @Test
    void theRateLimitRefusesPerIp() throws Exception {
        for (int i = 0; i < AuthRateLimiter.DEMO_PER_IP; i++) {
            createDemoAccount().andExpect(status().isCreated());
        }
        createDemoAccount().andExpect(status().isTooManyRequests());
    }

    private ResultActions createDemoAccount() throws Exception {
        return mvc.perform(post("/api/demo/accounts").with(cookieCsrf()));
    }

    private ResultActions login(MockHttpSession session, String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").with(cookieCsrf()).session(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)));
    }
}