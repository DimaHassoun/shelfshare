package com.shelfshare.backend.auth;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Stream;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.support.AbstractIntegrationTest;

/* Signup is anonymous: no test here sets a current user. */
@ExtendWith(OutputCaptureExtension.class)
class SignupApiTest extends AbstractIntegrationTest {

    private static final String GOOD_PASSWORD = "purple hamster eats cheese";

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ExecutorService executor = Executors.newFixedThreadPool(2);

    @AfterEach
    void stopExecutor() {
        executor.shutdownNow();
    }

    // ---------- the happy path: normalization, hash, public library, response
    // shape ----------

    @Test
    void signupNormalizesStoresAnArgon2HashAndOpensTheLibrary() throws Exception {
        String suffix = newId().substring(0, 8);
        String sentUsername = "  Marta_" + suffix.toUpperCase() + " ";
        String storedUsername = "marta_" + suffix;

        MvcResult result = signup(sentUsername, " Marta@Example.COM ", GOOD_PASSWORD);

        assertThat(result.getResponse().getStatus()).isEqualTo(201);
        assertThat(result.getResponse().getHeader("Location")).isEqualTo("/api/users/" + storedUsername);
        assertThat(JsonPath.<String>read(body(result), "$.username")).isEqualTo(storedUsername);
        assertThat(JsonPath.<Boolean>read(body(result), "$.openLibrary")).isTrue();

        String email = jdbc.queryForObject("SELECT email FROM users WHERE username = ?", String.class,
                storedUsername);
        String hash = jdbc.queryForObject("SELECT password_hash FROM users WHERE username = ?", String.class,
                storedUsername);
        Boolean open = jdbc.queryForObject("SELECT is_open_library FROM users WHERE username = ?", Boolean.class,
                storedUsername);

        assertThat(email).isEqualTo("marta@example.com");
        assertThat(open).isTrue();
        assertThat(hash).startsWith("{" + PasswordConfig.ENCODING_ID + "}$argon2id$");
        assertThat(hash).doesNotContain(GOOD_PASSWORD);
        assertThat(passwordEncoder.matches(GOOD_PASSWORD, hash)).isTrue();
        assertThat(passwordEncoder.matches("some other password", hash)).isFalse();
    }

    @Test
    void responseHasNoHashNoPasswordAndNoEmail() throws Exception {
        String username = "resp_" + newId().substring(0, 8);

        MvcResult result = signup(username, username + "@example.com", GOOD_PASSWORD);

        assertThat(result.getResponse().getStatus()).isEqualTo(201);
        String body = body(result);
        assertThat(body).doesNotContain("argon2").doesNotContain(GOOD_PASSWORD).doesNotContain("@example.com");
        mvc.perform(MockMvcRequestBuilders.get("/api/users/{n}", username)).andExpect(jsonPath("$.passwordHash")
                .doesNotExist());
    }

    // ---------- duplicates ----------

    @Test
    void duplicateUsernameGives409WithItsCode() throws Exception {
        String username = "dupu_" + newId().substring(0, 8);
        assertThat(signup(username, username + "@example.com", GOOD_PASSWORD).getResponse().getStatus())
                .isEqualTo(201);

        MvcResult second = signup(username.toUpperCase(), "other_" + username + "@example.com", GOOD_PASSWORD);

        assertThat(second.getResponse().getStatus()).isEqualTo(409);
        assertThat(JsonPath.<String>read(body(second), "$.code")).isEqualTo(ErrorCodes.USERNAME_TAKEN);
        assertThat(body(second)).doesNotContain(username).doesNotContain(GOOD_PASSWORD);
        assertThat(count("SELECT COUNT(*) FROM users WHERE username = ?", username)).isEqualTo(1);
    }

    @Test
    void duplicateEmailInAnotherFormGives409WithItsCode() throws Exception {
        String suffix = newId().substring(0, 8);
        String email = "dupe_" + suffix + "@example.com";
        assertThat(signup("first_" + suffix, email, GOOD_PASSWORD).getResponse().getStatus()).isEqualTo(201);

        MvcResult second = signup("second_" + suffix, "  " + email.toUpperCase() + "  ", GOOD_PASSWORD);

        assertThat(second.getResponse().getStatus()).isEqualTo(409);
        assertThat(JsonPath.<String>read(body(second), "$.code")).isEqualTo(ErrorCodes.EMAIL_TAKEN);
        assertThat(body(second)).doesNotContain(suffix);
        assertThat(count("SELECT COUNT(*) FROM users WHERE username = ?", "second_" + suffix)).isZero();
    }

    /*
     * Two signups with the same new username at once: one 201, one 409 (the unique
     * index decides).
     */
    @RepeatedTest(5)
    void twoSignupsWithTheSameNewUsernameGiveOne201AndOne409() throws Exception {
        String suffix = newId().substring(0, 8);
        String username = "race_" + suffix;
        CyclicBarrier start = new CyclicBarrier(2);

        Future<Integer> first = executor.submit(() -> {
            start.await(10, SECONDS);
            return signup(username, "a_" + suffix + "@example.com", GOOD_PASSWORD).getResponse().getStatus();
        });
        Future<Integer> second = executor.submit(() -> {
            start.await(10, SECONDS);
            return signup(username, "b_" + suffix + "@example.com", GOOD_PASSWORD).getResponse().getStatus();
        });

        List<Integer> statuses = List.of(first.get(60, SECONDS), second.get(60, SECONDS));
        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        assertThat(count("SELECT COUNT(*) FROM users WHERE username = ?", username)).isEqualTo(1);
    }

    // ---------- reserved names ----------

    @ParameterizedTest
    @ValueSource(strings = { "admin", "Admin", "  SHELFSHARE ", "\uFF41\uFF44\uFF4D\uFF49\uFF4E" })
    void reservedUsernameIsRejectedAfterNormalization(String sent) throws Exception {
        String suffix = newId().substring(0, 8);

        MvcResult result = signup(sent, "reserved_" + suffix + "@example.com", GOOD_PASSWORD);

        assertThat(result.getResponse().getStatus()).isEqualTo(409);
        assertThat(JsonPath.<String>read(body(result), "$.code")).isEqualTo(ErrorCodes.USERNAME_RESERVED);
        assertThat(count("SELECT COUNT(*) FROM users WHERE email = ?", "reserved_" + suffix + "@example.com"))
                .isZero();
    }

    // ---------- weak passwords ----------

    @ParameterizedTest
    @MethodSource("weakPasswords")
    void weakPasswordIs400WithTheRightRule_noEcho_nothingStored(String password, String ruleKey) throws Exception {
        String suffix = newId().substring(0, 8);
        String username = "weak_" + suffix;

        MvcResult result = signup(username, username + "@example.com", password);

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat((Object) JsonPath.read(body(result), "$.errors." + ruleKey)).isNotNull();
        assertThat(body(result)).doesNotContain(password);
        assertThat(count("SELECT COUNT(*) FROM users WHERE username = ?", username)).isZero();
    }

    static Stream<Arguments> weakPasswords() {
        return Stream.of(
                Arguments.of("short-11chr", "passwordLengthValid"),
                Arguments.of("x".repeat(129), "passwordLengthValid"),
                Arguments.of("password1234", "passwordNotCommon"),
                Arguments.of("PASSWORD1234", "passwordNotCommon"),
                Arguments.of("aaaaaaaaaaaa", "passwordNotCommon"),
                Arguments.of("\u05E9\u05DC\u05D5\u05DD\u05E9\u05DC\u05D5\u05DD\u05E9\u05DC\u05D5\u05DD",
                        "passwordCharsValid"));
    }

    @Test
    void passwordEqualToTheEmailIsRejected() throws Exception {
        String suffix = newId().substring(0, 8);
        String email = "same_" + suffix + "@example.com";

        MvcResult result = signup("same_" + suffix, email, email.toUpperCase());

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat((Object) JsonPath.read(body(result), "$.errors.passwordDifferentFromAccountName")).isNotNull();
    }

    @Test
    void weakPasswordIsNotWrittenToTheLog(CapturedOutput output) throws Exception {
        String weak = "zq-98765xy";

        MvcResult result = signup("log_" + newId().substring(0, 8), "log_" + newId().substring(0, 8)
                + "@example.com", weak);

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat(output.getAll()).doesNotContain(weak);
    }

    // ---------- request shape (SEC-04) ----------

    @ParameterizedTest
    @ValueSource(strings = { "openLibrary", "id", "passwordHash", "role", "demoExpiresAt" })
    void extraFieldIs400AndStoresNothing(String field, CapturedOutput output) throws Exception {
        String username = "extra_" + newId().substring(0, 8);
        String json = """
                {"username":"%s","email":"%s@example.com","password":"%s","firstName":"A","lastName":"B","%s":"x"}
                """.formatted(username, username, GOOD_PASSWORD, field);

        MvcResult result = mvc.perform(MockMvcRequestBuilders.post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON).content(json.getBytes(StandardCharsets.UTF_8)))
                .andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat(count("SELECT COUNT(*) FROM users WHERE username = ?", username)).isZero();
        // The unknown-field path builds its message inside Jackson: the password must
        // not appear anywhere.
        assertThat(body(result)).doesNotContain(GOOD_PASSWORD);
        assertThat(output.getAll()).doesNotContain(GOOD_PASSWORD);
    }

    @Test
    void signupOutsideDemoModeStoresNoExpiry() throws Exception {
        String username = "noexp_" + newId().substring(0, 8);

        assertThat(signup(username, username + "@example.com", GOOD_PASSWORD).getResponse().getStatus())
                .isEqualTo(201);

        assertThat(count("SELECT COUNT(*) FROM users WHERE username = ? AND demo_expires_at IS NULL", username))
                .isEqualTo(1);
    }

    @Test
    void malformedJsonIs400AndThePasswordIsNotWrittenToTheLog(CapturedOutput output) throws Exception {
        String username = "bad_" + newId().substring(0, 8);
        // Truncated JSON: the password is already in the body when parsing fails.
        String json = "{\"username\":\"" + username + "\",\"password\":\"" + GOOD_PASSWORD + "\",\"firstName\":";

        MvcResult result = mvc.perform(MockMvcRequestBuilders.post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON).content(json.getBytes(StandardCharsets.UTF_8)))
                .andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat(body(result)).doesNotContain(GOOD_PASSWORD);
        assertThat(output.getAll()).doesNotContain(GOOD_PASSWORD);
        assertThat(count("SELECT COUNT(*) FROM users WHERE username = ?", username)).isZero();
    }

    // ---------- helpers ----------

    private MvcResult signup(String username, String email, String password) throws Exception {
        String json = """
                {"username":"%s","email":"%s","password":"%s","firstName":"Marta","lastName":"Levi"}
                """.formatted(username, email, password);
        return mvc.perform(MockMvcRequestBuilders.post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON).content(json.getBytes(StandardCharsets.UTF_8)))
                .andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }
}