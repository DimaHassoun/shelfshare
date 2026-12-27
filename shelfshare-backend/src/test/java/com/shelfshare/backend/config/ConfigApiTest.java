package com.shelfshare.backend.config;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

import jakarta.servlet.http.Cookie;

/* GET /api/config on the default profile, through the REAL security chain. */
class ConfigApiTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "purple hamster eats cheese";

    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private UserService userService;

    @BeforeEach
    void useRealSecurityChain() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void anonymousCallerGetsTheSafeDefaults() throws Exception {
        mvc.perform(get("/api/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demoMode").value(false))
                .andExpect(jsonPath("$.deletionGraceHours").value(360));
    }

    @Test
    void pendingDeletionUserStillGetsTheConfig() throws Exception {
        String username = "cfg_" + newId().substring(0, 8);
        String email = username + "@example.com";
        User user = userService.createAccount(username, email, passwordEncoder.encode(PASSWORD), "Cfg", "Tester");
        currentUser.set(user.getId());
        MockHttpSession session = new MockHttpSession();
        Cookie csrf = mvc.perform(get("/api/config")).andReturn().getResponse().getCookie("XSRF-TOKEN");

        mvc.perform(post("/api/auth/login").session(session)
                .cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk());

        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = ? WHERE id = ?",
                LocalDateTime.ofInstant(Instant.now(), ZoneOffset.UTC), user.getId());

        // Proves the status filter is active for this session...
        mvc.perform(get("/api/shelves").session(session))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(ErrorCodes.ACCOUNT_PENDING_DELETION));
        // ...and that it lets the config through.
        mvc.perform(get("/api/config").session(session)).andExpect(status().isOk());
    }
}