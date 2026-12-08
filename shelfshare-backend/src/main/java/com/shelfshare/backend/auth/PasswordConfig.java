package com.shelfshare.backend.auth;

import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/*
 * Password hashing. The id is stored in front of every hash, e.g. {argon2@SpringSecurity_v5_8}$argon2id$...
 * so another algorithm can be introduced later while old hashes keep verifying.
 */
@Configuration
public class PasswordConfig {

    public static final String ENCODING_ID = "argon2@SpringSecurity_v5_8";
    // Chosen from Argon2TuningTest output. OWASP minimum is 19 MiB with 2
    // iterations.
    // More memory costs RAM per concurrent hash: revisit when production hardware
    // and rate limits are known.
    // Raise MEMORY_KIB / ITERATIONS after measuring with Argon2TuningTest.
    // The parameters are stored inside each hash, so old hashes keep verifying
    // after a change.
    private static final int SALT_BYTES = 16;
    private static final int HASH_BYTES = 32;
    private static final int PARALLELISM = 1;
    private static final int MEMORY_KIB = 65536; // 64 MiB, measured about 0.5 s on the dev machine (lesson 11a)
    private static final int ITERATIONS = 3;

    /*
     * Builds the password encoder with the configured Argon2 parameters and
     * keeps the encoding id in front of stored hashes.
     */
    @Bean
    PasswordEncoder passwordEncoder() {
        PasswordEncoder argon2 = new Argon2PasswordEncoder(SALT_BYTES, HASH_BYTES, PARALLELISM, MEMORY_KIB,
                ITERATIONS);
        return new DelegatingPasswordEncoder(ENCODING_ID, Map.of(ENCODING_ID, argon2));
    }
}