package com.shelfshare.backend.auth;

import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

import jakarta.servlet.http.Cookie;

/* Forgot password, reset and change. The base class empties the rate-limit buckets and the sent emails. */
@ExtendWith(OutputCaptureExtension.class)
class PasswordApiTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "purple hamster eats cheese";
    private static final String NEW_PASSWORD = "orange walrus drinks tea 42";
    private static final String OTHER_PASSWORD = "yellow zebra sings loud 99";
    private static final Pattern LINK_TOKEN = Pattern.compile("#token=([A-Za-z0-9_-]+)");
    private static final String CSRF_COOKIE = "XSRF-TOKEN";
    private static final String CSRF_HEADER = "X-XSRF-TOKEN";

    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private UserService userService;

    private final ExecutorService executor = Executors.newFixedThreadPool(2);
    /* True once a test switched to the real security chain: then every request needs the CSRF token. */
    private boolean secure;

    @AfterEach
    void stopExecutor() {
        executor.shutdownNow();
    }

    // ---------- token storage ----------

    @Test
    void tokenIsStoredOnlyAsAHash_andNeverPrinted(CapturedOutput output) throws Exception {
        User user = newAccount();
        String token = requestToken(user);

        String stored = jdbc.queryForObject("SELECT token_hash FROM password_reset_tokens WHERE user_id = ?",
                String.class, user.getId());
        assertThat(stored).isEqualTo(ResetTokens.sha256Hex(token)).isNotEqualTo(token);
        assertThat(new PasswordResetRequested(user.getId(), token).toString()).doesNotContain(token);
        assertThat(output.getAll()).doesNotContain(token);
    }

    // ---------- forgot password ----------

    @Test
    void knownAndUnknownEmailsGiveTheSameAnswer_andOnlyTheKnownOneGetsMail() throws Exception {
        User user = newAccount();

        MvcResult known = forgot(email(user));
        MvcResult unknown = forgot("nobody_" + newId().substring(0, 8) + "@example.com");

        assertThat(known.getResponse().getStatus()).isEqualTo(202);
        assertThat(unknown.getResponse().getStatus()).isEqualTo(202);
        assertThat(unknown.getResponse().getContentAsString()).isEqualTo(known.getResponse().getContentAsString());
        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailSender.sent()).hasSize(1));
        await().during(500, MILLISECONDS).atMost(2, SECONDS)
                .untilAsserted(() -> assertThat(emailSender.sent()).hasSize(1));
        assertThat(emailSender.sent().getFirst().to()).isEqualTo(email(user));
    }

    @Test
    void forgotPasswordIsRateLimitedPerEmail_evenForAnUnknownAddress() throws Exception {
        String email = "nobody_" + newId().substring(0, 8) + "@example.com";

        for (int i = 1; i <= AuthRateLimiter.FORGOT_PER_EMAIL; i++) {
            assertThat(forgot(email).getResponse().getStatus()).as("request " + i).isEqualTo(202);
        }
        MvcResult limited = forgot(email);

        assertThat(limited.getResponse().getStatus()).isEqualTo(429);
        assertThat(Long.parseLong(limited.getResponse().getHeader("Retry-After"))).isPositive();
        assertThat(JsonPath.<String>read(body(limited), "$.code")).isEqualTo(ErrorCodes.RATE_LIMITED);
    }

    // ---------- reset ----------

    @Test
    void resetWorksOnce_bumpsTheVersion_andTheTokenCannotBeReused() throws Exception {
        User user = newAccount();
        String token = requestToken(user);

        assertThat(reset(token, NEW_PASSWORD).getResponse().getStatus()).isEqualTo(204);

        assertThat(passwordEncoder.matches(NEW_PASSWORD, hashOf(user))).isTrue();
        assertThat(credentialsVersionOf(user)).isEqualTo(1);
        assertThat(count("SELECT COUNT(*) FROM password_reset_tokens WHERE user_id = ?", user.getId())).isZero();
        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailSender.sent()).hasSize(2));
        assertThat(emailSender.sent().getLast().subject()).isEqualTo("Your ShelfShare password was changed");

        MvcResult reused = reset(token, OTHER_PASSWORD);
        MvcResult unknown = reset(ResetTokens.newToken(), OTHER_PASSWORD);
        assertThat(reused.getResponse().getStatus()).isEqualTo(400);
        assertThat(unknown.getResponse().getStatus()).isEqualTo(400);
        assertThat(body(reused)).isEqualTo(body(unknown)); // one generic answer
        assertThat(passwordEncoder.matches(NEW_PASSWORD, hashOf(user))).isTrue();
    }

    @Test
    void expiredTokenGives400AndChangesNothing() throws Exception {
        User user = newAccount();
        String token = requestToken(user);
        jdbc.update("UPDATE password_reset_tokens SET expires_at = ? WHERE user_id = ?",
                LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1), user.getId());
        String before = hashOf(user);

        assertThat(reset(token, NEW_PASSWORD).getResponse().getStatus()).isEqualTo(400);

        assertThat(hashOf(user)).isEqualTo(before);
        assertThat(credentialsVersionOf(user)).isZero();
    }

    @Test
    void aWeakNewPasswordGives400AndKeepsTheToken() throws Exception {
        User user = newAccount();
        String token = requestToken(user);

        MvcResult result = reset(token, "short");

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat((Object) JsonPath.read(body(result), "$.errors.passwordLengthValid")).isNotNull();
        assertThat(count("SELECT COUNT(*) FROM password_reset_tokens WHERE user_id = ?", user.getId())).isEqualTo(1);
    }

    /* Two resets with one token at once: one 204, one 400, and the version is bumped exactly once. */
    @RepeatedTest(20)
    void twoParallelResetsWithOneTokenGiveOne204AndOne400() throws Exception {
        User user = newAccount();
        String token = requestToken(user);
        CyclicBarrier start = new CyclicBarrier(2);

        Future<Integer> first = executor.submit(() -> {
            start.await(10, SECONDS);
            return reset(token, NEW_PASSWORD).getResponse().getStatus();
        });
        Future<Integer> second = executor.submit(() -> {
            start.await(10, SECONDS);
            return reset(token, OTHER_PASSWORD).getResponse().getStatus();
        });

        assertThat(List.of(first.get(30, SECONDS), second.get(30, SECONDS))).containsExactlyInAnyOrder(204, 400);
        assertThat(credentialsVersionOf(user)).isEqualTo(1);
    }

    // ---------- change ----------

    @Test
    void changeNeedsTheCurrentPassword() throws Exception {
        User user = newAccount();
        currentUser.set(user.getId());
        String before = hashOf(user);

        MvcResult wrong = change("not the right password", NEW_PASSWORD);
        assertThat(wrong.getResponse().getStatus()).isEqualTo(403);
        assertThat(JsonPath.<String>read(body(wrong), "$.code")).isEqualTo(ErrorCodes.WRONG_PASSWORD);
        assertThat(hashOf(user)).isEqualTo(before);
        assertThat(credentialsVersionOf(user)).isZero();

        assertThat(change(PASSWORD, NEW_PASSWORD).getResponse().getStatus()).isEqualTo(204);
        assertThat(passwordEncoder.matches(NEW_PASSWORD, hashOf(user))).isTrue();
        assertThat(credentialsVersionOf(user)).isEqualTo(1);
        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailSender.sent()).hasSize(1));
        assertThat(emailSender.sent().getFirst().subject()).isEqualTo("Your ShelfShare password was changed");
    }

    @Test
    void aWeakOrUnchangedNewPasswordGives400AndChangesNothing() throws Exception {
        User user = newAccount();
        currentUser.set(user.getId());
        String before = hashOf(user);

        MvcResult weak = change(PASSWORD, "short");
        MvcResult same = change(PASSWORD, PASSWORD);

        assertThat(weak.getResponse().getStatus()).isEqualTo(400);
        assertThat((Object) JsonPath.read(body(weak), "$.errors.passwordLengthValid")).isNotNull();
        assertThat(same.getResponse().getStatus()).isEqualTo(400);
        assertThat((Object) JsonPath.read(body(same), "$.errors.newPasswordDifferent")).isNotNull();
        assertThat(hashOf(user)).isEqualTo(before);
    }

    @Test
    void changeAttemptsAreRateLimitedEvenWithTheCorrectPassword() throws Exception {
        User user = newAccount();
        currentUser.set(user.getId());

        for (int i = 1; i <= AuthRateLimiter.PASSWORD_CHANGE_PER_ACCOUNT; i++) {
            assertThat(change("wrong guess " + i, NEW_PASSWORD).getResponse().getStatus()).isEqualTo(403);
        }
        MvcResult limited = change(PASSWORD, NEW_PASSWORD);

        assertThat(limited.getResponse().getStatus()).isEqualTo(429);
        assertThat(credentialsVersionOf(user)).isZero();
    }

    // ---------- old sessions (real security chain) ----------

    @Test
    void oldSessionsEndAfterAResetAndAfterAChange() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        secure = true;
        User user = newAccount();
        currentUser.set(user.getId()); // the test CurrentUser; the session is the real identity of the filter

        MockHttpSession first = login(user, PASSWORD);
        mvc.perform(get("/api/shelves").session(first)).andExpect(status().isOk());

        String token = requestToken(user);
        assertThat(reset(token, NEW_PASSWORD).getResponse().getStatus()).isEqualTo(204);
        mvc.perform(get("/api/shelves").session(first)).andExpect(status().isUnauthorized());

        MockHttpSession second = login(user, NEW_PASSWORD);
        mvc.perform(get("/api/shelves").session(second)).andExpect(status().isOk());
        mvc.perform(csrf(put("/api/users/me/password").session(second)
                .contentType(MediaType.APPLICATION_JSON)
                .content(changeJson(NEW_PASSWORD, OTHER_PASSWORD))))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/shelves").session(second)).andExpect(status().isUnauthorized());
    }

    // ---------- helpers ----------

    private User newAccount() {
        String username = "pw_" + newId().substring(0, 8);
        return userService.createAccount(username, username + "@example.com",
                passwordEncoder.encode(PASSWORD), "Pw", "Tester");
    }

    private static String email(User user) {
        return user.getUsername() + "@example.com";
    }

    /* Asks for a reset and reads the raw token from the link in the (recorded) email. */
    private String requestToken(User user) throws Exception {
        emailSender.clear();
        assertThat(forgot(email(user)).getResponse().getStatus()).isEqualTo(202);
        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailSender.sent()).hasSize(1));
        Matcher matcher = LINK_TOKEN.matcher(emailSender.sent().getFirst().body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private MvcResult forgot(String email) throws Exception {
        return mvc.perform(csrf(post("/api/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\"}"))).andReturn();
    }

    private MvcResult reset(String token, String newPassword) throws Exception {
        return mvc.perform(csrf(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\",\"newPassword\":\"" + newPassword + "\"}"))).andReturn();
    }

    private MvcResult change(String current, String next) throws Exception {
        return mvc.perform(csrf(put("/api/users/me/password").contentType(MediaType.APPLICATION_JSON)
                .content(changeJson(current, next)))).andReturn();
    }

    private static String changeJson(String current, String next) {
        return "{\"currentPassword\":\"" + current + "\",\"newPassword\":\"" + next + "\"}";
    }

    private MockHttpSession login(User user, String password) throws Exception {
        MockHttpSession session = new MockHttpSession();
        MvcResult result = mvc.perform(csrf(post("/api/auth/login").session(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email(user) + "\",\"password\":\"" + password + "\"}"))).andReturn();
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        return session;
    }

    /* Like the browser: one GET makes the server set the XSRF-TOKEN cookie, then it is sent back as cookie and header. */
    private MockHttpServletRequestBuilder csrf(MockHttpServletRequestBuilder builder) throws Exception {
        if (!secure) {
            return builder;
        }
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

    private String hashOf(User user) {
        return jdbc.queryForObject("SELECT password_hash FROM users WHERE id = ?", String.class, user.getId());
    }

    private int credentialsVersionOf(User user) {
        Integer version = jdbc.queryForObject("SELECT credentials_version FROM users WHERE id = ?",
                Integer.class, user.getId());
        return version == null ? 0 : version;
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }
}