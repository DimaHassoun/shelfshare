package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/* Plain unit test: no Spring context, no database. */
class PasswordEncoderTest {

    private static final String PASSWORD = "purple hamster eats cheese";

    private final PasswordEncoder encoder = new PasswordConfig().passwordEncoder();

    @Test
    void newHashesCarryTheAlgorithmIdAndTheChosenCost() {
        String hash = encoder.encode(PASSWORD);

        assertThat(hash).startsWith("{" + PasswordConfig.ENCODING_ID + "}$argon2id$v=19$m=65536,t=3,p=1$");
        assertThat(encoder.matches(PASSWORD, hash)).isTrue();
        assertThat(encoder.matches("a different password", hash)).isFalse();
    }

    @Test
    void hashesCreatedWithAnOlderCostStillVerify() {
        // Same shape as the first hashes of lesson 11a: 16 MiB, 2 iterations.
        String oldHash = "{" + PasswordConfig.ENCODING_ID + "}"
                + new Argon2PasswordEncoder(16, 32, 1, 16384, 2).encode(PASSWORD);

        assertThat(encoder.matches(PASSWORD, oldHash)).isTrue();
        assertThat(encoder.matches("a different password", oldHash)).isFalse();
    }

    @Test
    void theSamePasswordGivesADifferentHashEveryTime() {
        assertThat(encoder.encode(PASSWORD)).isNotEqualTo(encoder.encode(PASSWORD));
    }
}