package com.shelfshare.backend.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class CorsTest extends AbstractIntegrationTest {

    private static final String ALLOWED = "http://localhost:5173";
    private static final String EVIL = "http://evil.example";

    @Test
    void preflightFromAllowedOrigin() throws Exception {
        mvc.perform(options("/api/shelves")
                .header("Origin", ALLOWED)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", ALLOWED))
                .andExpect(header().doesNotExist("Access-Control-Allow-Credentials"))
                .andExpect(r -> {
                    assertThat(r.getResponse().getHeader("Access-Control-Allow-Methods")).contains("POST");
                    assertThat(r.getResponse().getHeader("Access-Control-Allow-Headers"))
                            .containsIgnoringCase("content-type");
                });
    }

    @Test
    void preflightFromOtherOriginIsRejected() throws Exception {
        mvc.perform(options("/api/shelves")
                .header("Origin", EVIL)
                .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void preflightWithUnlistedMethodOrHeaderIsRejected() throws Exception {
        mvc.perform(options("/api/shelves").header("Origin", ALLOWED)
                .header("Access-Control-Request-Method", "PATCH"))
                .andExpect(status().isForbidden());
        mvc.perform(options("/api/shelves").header("Origin", ALLOWED)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "x-evil"))
                .andExpect(status().isForbidden());
    }

    /*
     * Checks only the CORS response headers on a real (non-preflight) request.
     * It does not assert the status: this test sends no current user, so the
     * endpoint
     * fails closed (HTTP 500) and the CORS headers are still present. Endpoint
     * success
     * is covered elsewhere.
     */
    @Test
    void actualRequestExposesRetryAfterToAllowedOrigin() throws Exception {
        User me = createUser("cors");
        currentUser.set(me.getId());

        mvc.perform(get("/api/shelves").header("Origin", ALLOWED))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", ALLOWED))
                .andExpect(header().string("Access-Control-Expose-Headers", "Retry-After"));
    }

    @Test
    void getFromOtherOriginIsRejectedBeforeTheController() throws Exception {
        mvc.perform(get("/api/shelves").header("Origin", EVIL))
                .andExpect(status().isForbidden());
    }
}