package com.shelfshare.backend.auth;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

/*
 * A measuring tool, not a regression test: it only runs with -Dtune=true.
 * It prints the average time of one hash for several memory/iteration settings.
 */
@EnabledIfSystemProperty(named = "tune", matches = "true")
class Argon2TuningTest {

    private static final int[][] CANDIDATES = {
            { 16384, 2 }, { 19456, 2 }, { 65536, 3 }, { 131072, 3 }, { 131072, 4 }
    };

    @Test
    void printHashTimes() {
        for (int[] candidate : CANDIDATES) {
            Argon2PasswordEncoder encoder = new Argon2PasswordEncoder(16, 32, 1, candidate[0], candidate[1]);
            encoder.encode("warm up the JIT first"); // not measured
            long start = System.nanoTime();
            for (int i = 0; i < 5; i++) {
                encoder.encode("purple hamster eats cheese");
            }
            long averageMs = (System.nanoTime() - start) / 5 / 1_000_000;
            System.out.printf("TUNING memory=%d KiB iterations=%d average=%d ms%n", candidate[0], candidate[1],
                    averageMs);
        }
    }
}