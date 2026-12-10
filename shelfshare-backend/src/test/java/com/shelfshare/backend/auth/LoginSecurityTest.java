package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.UserService;

import jakarta.servlet.http.Cookie;

/*
 * Runs the REAL security filter chain (springSecurity()). The other tests do not apply it.
 * CSRF works exactly like in the browser: the token comes from the XSRF-TOKEN cookie that the server
 * sets on an earlier response, and is sent back both as a cookie and in the X-XSRF-TOKEN header.
 * (spring-security-test's csrf() is not used: it swaps the token repository and skips our handler.)
 */
class LoginSecurityTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "purple hamster eats cheese";
    private static final String CSRF_COOKIE = "XSRF-TOKEN";
    private static final String CSRF_HEADER = "X-XSRF-TOKEN";

    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private UserService userService;

    @Value("${server.servlet.session.cookie.http-only}")
    private boolean cookieHttpOnly;
    @Value("${server.servlet.session.cookie.same-site}")
    private String cookieSameSite;

    private String username;
    private String email;

    @BeforeEach
    void buildSecureMvcAndAccount() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        String suffix = newId().substring(0, 8);
        username = "login_" + suffix;
        email = "login_" + suffix + "@example.com";
        userService.createAccount(username, email, passwordEncoder.encode(PASSWORD), "Login", "Tester");
    }

    /*
     * MockMvc has no servlet container, so it can not emit the real session
     * Set-Cookie header.
     * This checks the configuration only; the curl commands in the lesson check the
     * real header.
     */
    @Test
    void sessionCookieIsConfiguredHttpOnlyAndLax() {
        assertThat(cookieHttpOnly).isTrue();
        assertThat(cookieSameSite).isEqualToIgnoringCase("lax");
    }

    @Test
    void unknownEmailAndWrongPasswordGiveTheIdentical401Body() throws Exception {
        MvcResult wrongPassword = login(null, email, "some other password");
        MvcResult unknownEmail = login(null, "nobody_" + newId() + "@example.com", PASSWORD);

        assertThat(wrongPassword.getResponse().getStatus()).isEqualTo(401);
        assertThat(unknownEmail.getResponse().getStatus()).isEqualTo(401);
        String body = wrongPassword.getResponse().getContentAsString();
        assertThat(body).isEqualTo(unknownEmail.getResponse().getContentAsString());
        assertThat(JsonPath.<String>read(body, "$.code")).isEqualTo(ErrorCodes.INVALID_CREDENTIALS);
        assertThat(body).doesNotContain(email).doesNotContain(username);
    }

    @Test
    void protectedEndpointsWithoutASessionGive401() throws Exception {
        for (String path : new String[] { "/api/users/me", "/api/users", "/api/shelves",
                "/api/locations", "/api/cities" }) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void postWithoutTheCsrfTokenGives403() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(loginJson(email, PASSWORD)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(ErrorCodes.ACCESS_DENIED));
        mvc.perform(post("/api/auth/logout")).andExpect(status().isForbidden());
    }

    @Test
    void loginReturnsTheOwnerViewAndChangesTheSessionId() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String idBeforeLogin = session.getId();

        MvcResult result = mvc.perform(withCsrf(post("/api/auth/login").session(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginJson(email, PASSWORD))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();

        String idAfterLogin = result.getRequest().getSession(false).getId();
        assertThat(idAfterLogin).isNotEqualTo(idBeforeLogin);
        assertThat(result.getResponse().getContentAsString()).doesNotContain("argon2").doesNotContain(PASSWORD);
    }

    @Test
    void loginNormalizesTheEmailLikeSignup() throws Exception {
        MvcResult result = login(null, "  " + email.toUpperCase() + " ", PASSWORD);

        assertThat(result.getResponse().getStatus()).isEqualTo(200);
    }

    @Test
    void logoutMakesTheNextRequestUnauthenticated() throws Exception {
        MockHttpSession session = new MockHttpSession();
        MvcResult loggedIn = login(session, email, PASSWORD);
        assertThat(loggedIn.getResponse().getStatus()).isEqualTo(200);

        // Logout needs an authenticated session, so 204 proves that the login session
        // really works.
        mvc.perform(withCsrf(post("/api/auth/logout").session(session)))
                .andExpect(status().isNoContent());
        mvc.perform(withCsrf(post("/api/auth/logout").session(session)))
                .andExpect(status().isUnauthorized());
    }

    // ---------- helpers ----------

    /*
     * Like the browser: one harmless GET makes the server set the XSRF-TOKEN
     * cookie, even on its 401 answer.
     */
    private String fetchCsrfToken() throws Exception {
        MvcResult result = mvc.perform(get("/api/users/me")).andReturn();
        for (String header : result.getResponse().getHeaders("Set-Cookie")) {
            if (header.startsWith(CSRF_COOKIE + "=")) {
                int end = header.indexOf(';');
                return header.substring(CSRF_COOKIE.length() + 1, end < 0 ? header.length() : end);
            }
        }
        throw new AssertionError("The server did not set the " + CSRF_COOKIE + " cookie on the first response");
    }

    private MockHttpServletRequestBuilder withCsrf(MockHttpServletRequestBuilder builder) throws Exception {
        String token = fetchCsrfToken();
        return builder.cookie(new Cookie(CSRF_COOKIE, token)).header(CSRF_HEADER, token);
    }

    private MvcResult login(MockHttpSession session, String loginEmail, String password) throws Exception {
        MockHttpServletRequestBuilder request = post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginJson(loginEmail, password));
        if (session != null) {
            request.session(session);
        }
        return mvc.perform(withCsrf(request)).andReturn();
    }

    private static String loginJson(String loginEmail, String password) {
        return """
                {"email":"%s","password":"%s"}
                """.formatted(loginEmail, password);
    }
}