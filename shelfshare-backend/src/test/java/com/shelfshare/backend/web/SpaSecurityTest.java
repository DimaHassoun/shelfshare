package com.shelfshare.backend.web;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.springframework.test.web.servlet.MockMvc;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

@SpringBootTest
@AutoConfigureMockMvc
class SpaSecurityTest {

    @Autowired
    MockMvc mvc;

    @Test
    void apiRequiresSession() throws Exception {
        mvc.perform(get("/api/shelves"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rootIsPublic() throws Exception {
        // index.html may be absent in tests, so only assert it is not blocked.
        mvc.perform(get("/"))
                .andExpect(result -> assertNotEquals(401, result.getResponse().getStatus()));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/login", "/signup", "/forgot-password", "/reset-password",
            "/library", "/discover", "/shelves/1",
            "/users/john.doe", "/users/john.doe/profile",
            "/settings", "/settings/profile", "/settings/privacy"
    })
    void clientRouteForwardsToIndex(String route) throws Exception {
        mvc.perform(get(route))
                .andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void otherActuatorEndpointsAreBlocked() throws Exception {
        mvc.perform(get("/actuator/env"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void signupIsPublic() throws Exception {
        // An empty body fails validation, but security must not reject it.
        mvc.perform(post("/api/auth/signup").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(result -> assertNotEquals(401, result.getResponse().getStatus()));
    }
}
