package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

import jakarta.servlet.http.Cookie;

/* Deletion request and cancel, the status allowlist filter (real security chain) and the hidden-when-pending reads. */
class AccountDeletionApiTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "purple hamster eats cheese";
    private static final String URL = "/api/users/me/deletion-request";
    private static final String CSRF_COOKIE = "XSRF-TOKEN";
    private static final String CSRF_HEADER = "X-XSRF-TOKEN";

    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private UserService userService;

    // ---------- pending accounts are hidden ----------

    @Test
    void pendingAccountIsHiddenFromEveryPublicReadButTheOwnerStillSeesIt() throws Exception {
        User owner = createUser("pend");
        open(owner);
        User other = createUser("othr");
        open(other); // two open libraries, so a page of size 1 is full and the count query runs
        User viewer = createUser("view");
        Shelf shelf = createShelf(owner, "Hidden");
        Book book = createBookOn(owner, shelf, "Secret");
        String[] paths = { "/api/users/" + owner.getUsername(), "/api/shelves/" + shelf.getId(),
                "/api/shelves/" + shelf.getId() + "/books", "/api/books/" + book.getId() };

        currentUser.set(viewer.getId());
        for (String path : paths) {
            assertThat(httpStatus(path)).as(path).isEqualTo(200);
        }
        int totalBefore = discoverTotal();

        markPending(owner.getId(), Instant.now().minus(Duration.ofDays(1)));

        for (String path : paths) {
            assertThat(httpStatus(path)).as(path).isEqualTo(404);
        }
        assertThat(discoverTotal()).isEqualTo(totalBefore - 1);

        currentUser.set(owner.getId());
        assertThat(httpStatus(paths[1])).isEqualTo(200);
        assertThat(httpStatus(paths[2])).isEqualTo(200);
        assertThat(httpStatus(paths[3])).isEqualTo(200);
    }

    // ---------- request ----------

    @Test
    void correctPasswordStartsTheGracePeriod() throws Exception {
        User user = newAccount();
        currentUser.set(user.getId());

        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json(PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("PENDING_DELETION"))
                .andExpect(jsonPath("$.deletionRequestedAt").isNotEmpty());

        assertThat(statusOf(user)).isEqualTo("PENDING_DELETION");
        assertThat(jdbc.queryForObject("SELECT deletion_requested_at IS NOT NULL FROM users WHERE id = ?",
                Boolean.class, user.getId())).isTrue();
        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailSender.sent()).hasSize(1));
        assertThat(emailSender.sent().getFirst().to()).isEqualTo(user.getUsername() + "@example.com");
    }

    @Test
    void wrongPasswordGives403WithItsCodeAndChangesNothing() throws Exception {
        User user = newAccount();
        currentUser.set(user.getId());

        MvcResult result = mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON)
                .content(json("not the right password"))).andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(403);
        String body = result.getResponse().getContentAsString();
        assertThat(JsonPath.<String>read(body, "$.code")).isEqualTo(ErrorCodes.WRONG_PASSWORD);
        assertThat(body).doesNotContain("not the right password");
        assertThat(statusOf(user)).isEqualTo("ACTIVE");
        assertThat(emailSender.sent()).isEmpty();
    }

    @Test
    void secondDeletionRequestDoesNotSendAnotherEmail() throws Exception {
        User user = newAccount();
        currentUser.set(user.getId());

        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json(PASSWORD)))
                .andExpect(status().isOk());
        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailSender.sent()).hasSize(1));

        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json(PASSWORD)))
                .andExpect(status().isOk());

        await().during(1, SECONDS).atMost(3, SECONDS)
                .untilAsserted(() -> assertThat(emailSender.sent()).hasSize(1));
    }

    @Test
    void passwordGuessingIsRateLimitedPerUserEvenWithTheCorrectPassword() throws Exception {
        User user = newAccount();
        currentUser.set(user.getId());

        for (int i = 1; i <= AuthRateLimiter.DELETION_PASSWORD_PER_ACCOUNT; i++) {
            mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json("wrong guess " + i)))
                    .andExpect(status().isForbidden());
        }
        MvcResult limited = mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json(PASSWORD)))
                .andReturn();

        assertThat(limited.getResponse().getStatus()).isEqualTo(429);
        assertThat(Long.parseLong(limited.getResponse().getHeader("Retry-After"))).isPositive();
        assertThat(statusOf(user)).isEqualTo("ACTIVE");
    }

    // ---------- cancel ----------

    @Test
    void cancelBeforeTheGracePeriodEndsRestoresTheAccountAndItsVisibility() throws Exception {
        User user = newAccount();
        User viewer = createUser("view");
        markPending(user.getId(), Instant.now().minus(Duration.ofDays(1)));

        currentUser.set(viewer.getId());
        assertThat(httpStatus("/api/users/" + user.getUsername())).isEqualTo(404);

        currentUser.set(user.getId());
        mvc.perform(delete(URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
                .andExpect(jsonPath("$.deletionRequestedAt").doesNotExist());

        assertThat(statusOf(user)).isEqualTo("ACTIVE");
        assertThat(jdbc.queryForObject("SELECT deletion_requested_at IS NULL FROM users WHERE id = ?",
                Boolean.class, user.getId())).isTrue();
        currentUser.set(viewer.getId());
        assertThat(httpStatus("/api/users/" + user.getUsername())).isEqualTo(200);
    }

    @Test
    void cancelAfterTheGracePeriodGives409AndTheAccountStaysPending() throws Exception {
        User user = newAccount();
        markPending(user.getId(), Instant.now().minus(Duration.ofDays(16)));
        currentUser.set(user.getId());

        MvcResult result = mvc.perform(delete(URL)).andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(409);
        assertThat(JsonPath.<String>read(result.getResponse().getContentAsString(), "$.code"))
                .isEqualTo(ErrorCodes.DELETION_ALREADY_DUE);
        assertThat(statusOf(user)).isEqualTo("PENDING_DELETION");
    }

    // ---------- the status filter (real security chain) ----------

    @Test
    void pendingSessionIsLimitedToThreeRequestsAndAPurgedAccountGets401() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        User user = newAccount();
        currentUser.set(user.getId()); // the test CurrentUser; the session below is the real identity of the filter
        MockHttpSession session = new MockHttpSession();

        MvcResult login = mvc.perform(withCsrf(post("/api/auth/login").session(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + user.getUsername() + "@example.com\",\"password\":\"" + PASSWORD + "\"}")))
                .andReturn();
        assertThat(login.getResponse().getStatus()).isEqualTo(200);
        mvc.perform(get("/api/shelves").session(session)).andExpect(status().isOk());

        markPending(user.getId(), Instant.now().minus(Duration.ofDays(1)));

        mvc.perform(get("/api/shelves").session(session))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(ErrorCodes.ACCOUNT_PENDING_DELETION));
        mvc.perform(get("/api/users/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("PENDING_DELETION"));
        mvc.perform(withCsrf(delete(URL).session(session)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"));
        mvc.perform(get("/api/shelves").session(session)).andExpect(status().isOk());

        jdbc.update("DELETE FROM users WHERE id = ?", user.getId());
        mvc.perform(get("/api/shelves").session(session)).andExpect(status().isUnauthorized());
    }

    // ---------- helpers ----------

    /* Creates an account with credentials: email is "<username>@example.com". */
    private User newAccount() {
        String username = "del_" + newId().substring(0, 8);
        return userService.createAccount(username, username + "@example.com",
                passwordEncoder.encode(PASSWORD), "Del", "Tester");
    }

    private void open(User user) {
        jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", user.getId());
    }

    /* One statement sets both columns, as the CHECK constraint requires. Bound as UTC wall-clock time. */
    private void markPending(String userId, Instant requestedAt) {
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = ? WHERE id = ?",
                LocalDateTime.ofInstant(requestedAt, ZoneOffset.UTC), userId);
    }

    private String statusOf(User user) {
        return jdbc.queryForObject("SELECT account_status FROM users WHERE id = ?", String.class, user.getId());
    }

    /* Not named "status": that would hide the static import used by andExpect(status()...). */
    private int httpStatus(String path) throws Exception {
        return mvc.perform(get(path)).andReturn().getResponse().getStatus();
    }

    private int discoverTotal() throws Exception {
        String body = mvc.perform(get("/api/users").param("size", "1")).andReturn().getResponse()
                .getContentAsString();
        return ((Number) JsonPath.read(body, "$.total")).intValue();
    }

    private static String json(String password) {
        return "{\"password\":\"" + password + "\"}";
    }

    /* Like the browser: one GET makes the server set the XSRF-TOKEN cookie, then it is sent back as cookie and header. */
    private MockHttpServletRequestBuilder withCsrf(MockHttpServletRequestBuilder builder) throws Exception {
        MvcResult result = mvc.perform(get("/api/users/me")).andReturn();
        String token = null;
        for (String header : result.getResponse().getHeaders("Set-Cookie")) {
            if (header.startsWith(CSRF_COOKIE + "=")) {
                int end = header.indexOf(';');
                token = header.substring(CSRF_COOKIE.length() + 1, end < 0 ? header.length() : end);
            }
        }
        if (token == null) {
            throw new AssertionError("The server did not set the " + CSRF_COOKIE + " cookie");
        }
        return builder.cookie(new Cookie(CSRF_COOKIE, token)).header(CSRF_HEADER, token);
    }
}