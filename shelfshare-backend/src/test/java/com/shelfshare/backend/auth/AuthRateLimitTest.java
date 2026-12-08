package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;

/* Rate limits and the hashing gate of the anonymous endpoints. The base class empties the buckets before each test. */
class AuthRateLimitTest extends AbstractIntegrationTest {

    private static final String IP_A = "10.1.1.1";
    private static final String IP_B = "10.1.1.2";
    private static final String GOOD_PASSWORD = "purple hamster eats cheese";

    @Autowired
    private HashingGate hashingGate;

    @Test
    void loginAttemptPastTheLimitGets429AndOtherEmailsAndIpsAreUnaffected() throws Exception {
        String email = "rl_" + newId().substring(0, 8) + "@example.com";

        for (int i = 1; i <= AuthRateLimiter.LOGIN_PER_ACCOUNT; i++) {
            assertThat(login(email, IP_A).getResponse().getStatus()).as("attempt " + i).isEqualTo(401);
        }

        MvcResult limited = login(email, IP_A);
        assertThat(limited.getResponse().getStatus()).isEqualTo(429);
        assertThat(Long.parseLong(limited.getResponse().getHeader("Retry-After"))).isPositive();
        assertThat(JsonPath.<String>read(body(limited), "$.code")).isEqualTo(ErrorCodes.RATE_LIMITED);
        assertThat(body(limited)).doesNotContain(email).doesNotContain(IP_A);

        // A different email from the same IP, and the same email from a different IP, are not limited.
        String otherEmail = "other_" + newId().substring(0, 8) + "@example.com";
        assertThat(login(otherEmail, IP_A).getResponse().getStatus()).isEqualTo(401);
        assertThat(login(email, IP_B).getResponse().getStatus()).isEqualTo(401);
    }

    @Test
    void signupPastTheLimitGets429AndAnotherIpIsUnaffected() throws Exception {
        for (int i = 1; i <= AuthRateLimiter.SIGNUP_PER_IP; i++) {
            assertThat(signup(IP_A).getResponse().getStatus()).as("signup " + i).isEqualTo(201);
        }

        MvcResult limited = signup(IP_A);
        assertThat(limited.getResponse().getStatus()).isEqualTo(429);
        assertThat(Long.parseLong(limited.getResponse().getHeader("Retry-After"))).isPositive();
        assertThat(JsonPath.<String>read(body(limited), "$.code")).isEqualTo(ErrorCodes.RATE_LIMITED);

        assertThat(signup(IP_B).getResponse().getStatus()).isEqualTo(201);
    }

    /* Lock-holder pattern: the test holds every permit, so the next hash cannot start. */
    @Test
    void whenAllHashingPermitsAreHeldTheRequestGets503WithRetryAfter() throws Exception {
        String email = "gate_" + newId().substring(0, 8) + "@example.com";

        int held = hashingGate.permits().drainPermits();
        try {
            MvcResult busy = login(email, IP_A);

            assertThat(busy.getResponse().getStatus()).isEqualTo(503);
            assertThat(busy.getResponse().getHeader("Retry-After")).isEqualTo("1");
            assertThat(body(busy)).doesNotContain(email);
        } finally {
            hashingGate.permits().release(held);
        }

        // With the permits back, the same request is processed normally (wrong password: 401).
        assertThat(login(email, IP_A).getResponse().getStatus()).isEqualTo(401);
    }

    // ---------- helpers ----------

    private MvcResult login(String email, String ip) throws Exception {
        String json = """
                {"email":"%s","password":"not the right password"}
                """.formatted(email);
        return mvc.perform(MockMvcRequestBuilders.post("/api/auth/login")
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.getBytes(StandardCharsets.UTF_8))).andReturn();
    }

    private MvcResult signup(String ip) throws Exception {
        String suffix = newId().substring(0, 8);
        String json = """
                {"username":"rl_%s","email":"rl_%s@example.com","password":"%s","firstName":"Marta","lastName":"Levi"}
                """.formatted(suffix, suffix, GOOD_PASSWORD);
        return mvc.perform(MockMvcRequestBuilders.post("/api/auth/signup")
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.getBytes(StandardCharsets.UTF_8))).andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }
}