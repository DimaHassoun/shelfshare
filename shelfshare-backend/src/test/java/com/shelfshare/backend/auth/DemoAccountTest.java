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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.awaitility.Awaitility.await;

import com.shelfshare.backend.user.User;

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

        @Test
    void visitorSeesTheSampleShelvesAndBooks() throws Exception {
        String body = createDemoAccount().andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String email = JsonPath.read(body, "$.email");
        String password = JsonPath.read(body, "$.password");
        // Tests replace CurrentUser, so point it at the new account.
        currentUser.set(jdbc.queryForObject("SELECT id FROM users WHERE email = ?", String.class, email));

        MockHttpSession session = new MockHttpSession();
        login(session, email, password).andExpect(status().isOk());

        String shelves = mvc.perform(get("/api/shelves").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items[0].name").value("Favorites"))
                .andExpect(jsonPath("$.items[0].bookCount").value(2))
                .andExpect(jsonPath("$.items[1].name").value("To Pass On"))
                .andExpect(jsonPath("$.items[1].bookCount").value(2))
                .andReturn().getResponse().getContentAsString();

        for (int i = 0; i < 2; i++) {
            String shelfId = JsonPath.read(shelves, "$.items[" + i + "].id");
            mvc.perform(get("/api/shelves/{id}/books", shelfId).session(session))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.total").value(2));
        }
    }

        @Test
    void creatingADemoAccountRemovesExpiredOnesInTheBackground() throws Exception {
        User old = createUser("old");
        jdbc.update("UPDATE users SET demo_expires_at = ? WHERE id = ?",
                LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1), old.getId());

        createDemoAccount().andExpect(status().isCreated());

        await().atMost(5, SECONDS)
                .untilAsserted(() -> assertThat(userRepository.existsById(old.getId())).isFalse());
    }
}