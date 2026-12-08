package com.shelfshare.backend.auth;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/*
 * Password rules (decision 11a): length 12 to 128, printable ASCII including space,
 * no composition rules, a blocklist of common passwords. A password is never trimmed or altered.
 */
final class PasswordPolicy {

    static final int MIN_LENGTH = 12;
    static final int MAX_LENGTH = 128;

    private static final Pattern PRINTABLE_ASCII = Pattern.compile("^[\\x20-\\x7E]+$");
    private static final String BLOCKLIST_RESOURCE = "/auth/common-passwords.txt";
    private static final Set<String> COMMON = loadBlocklist();

    private PasswordPolicy() {
    }

    /* Checks the inclusive 12-to-128-character signup length rule. */
    static boolean hasValidLength(String password) {
        return password.length() >= MIN_LENGTH && password.length() <= MAX_LENGTH;
    }

    /* Accepts printable ASCII only: spaces and common symbols are allowed; Unicode is not. */
    static boolean hasOnlyAllowedCharacters(String password) {
        return PRINTABLE_ASCII.matcher(password).matches();
    }

    /* Listed passwords (compared in lower case) and strings made of one repeated character. */
    static boolean isCommon(String password) {
        String lower = password.toLowerCase(Locale.ROOT);
        return COMMON.contains(lower) || lower.chars().distinct().count() == 1;
    }

    /* One word per line, lower case. Lines starting with # are comments. Fails fast if the file is missing. */
    private static Set<String> loadBlocklist() {
        try (InputStream in = PasswordPolicy.class.getResourceAsStream(BLOCKLIST_RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("Password blocklist resource is missing");
            }
            Set<String> words = new HashSet<>();
            BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
            String line;
            while ((line = reader.readLine()) != null) {
                String word = line.strip().toLowerCase(Locale.ROOT);
                if (!word.isEmpty() && !word.startsWith("#")) {
                    words.add(word);
                }
            }
            return Set.copyOf(words);
        } catch (IOException e) {
            throw new IllegalStateException("Password blocklist could not be read", e);
        }
    }
}