package com.shelfshare.backend.architecture;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;

class ArchitectureRulesTest {

    private static final Path MAIN = Path.of("src/main/java");

    private static List<Path> sources() throws IOException {
        try (Stream<Path> s = Files.walk(MAIN)) {
            return s.filter(p -> p.toString().endsWith(".java")).toList();
        }
    }

    private static String norm(Path p) {
        return p.toString().replace('\\', '/');
    }

    private static String read(Path p) throws IOException {
        return new String(Files.readAllBytes(p), StandardCharsets.ISO_8859_1);
    }

    private static void assertOnlyIn(String text, String... allowedSuffixes) throws IOException {
        List<String> hits = new ArrayList<>();
        for (Path p : sources()) {
            if (read(p).contains(text)) {
                hits.add(norm(p));
            }
        }
        hits.removeIf(h -> Arrays.stream(allowedSuffixes).anyMatch(h::endsWith));
        assertTrue(hits.isEmpty(), "'" + text + "' is not allowed in: " + hits);
    }

    @Test
    void onlyBookServiceConstructsBooks() throws IOException {
        assertOnlyIn("new Book(", "book/BookService.java");
    }

    @Test
    void onlyBookShelfServiceCreatesBooks() throws IOException {
        assertOnlyIn("bookService.create(", "bookshelf/BookShelfService.java");
    }

    @Test
    void shelfPackageDoesNotDependOnBookshelfPackage() throws IOException {
        List<String> hits = new ArrayList<>();
        for (Path p : sources()) {
            if (norm(p).contains("/backend/shelf/") && read(p).contains("com.shelfshare.backend.bookshelf")) {
                hits.add(norm(p));
            }
        }
        assertTrue(hits.isEmpty(), "shelf/ must not depend on bookshelf/: " + hits);
    }

    @Test
    void bookShelfServiceExists() throws IOException {
        Path file = MAIN.resolve("com/shelfshare/backend/bookshelf/BookShelfService.java");
        assertTrue(Files.exists(file),
                "BookShelfService.java not found at " + norm(file) + " (renamed or moved? update this test)");
    }

    @Test
    void bookShelfServiceUsesOtherFeaturesOnlyThroughServices() throws IOException {
        Path file = MAIN.resolve("com/shelfshare/backend/bookshelf/BookShelfService.java");
        assertTrue(Files.exists(file),
                "BookShelfService.java not found at " + norm(file) + " (renamed or moved? update this test)");

        String forbiddenRepositories = "\\b(BookRepository|ShelfRepository)\\b";

        for (Path p : sources()) {
            if (norm(p).endsWith("bookshelf/BookShelfService.java")) {
                String code = read(p);

                assertTrue(!java.util.regex.Pattern.compile(forbiddenRepositories).matcher(code).find(),
                        "BookShelfService must not use BookRepository or ShelfRepository");
            }
        }
    }

    @Test
    void onlyBookShelfServiceDeletesShelves() throws IOException {
        assertOnlyIn("shelfService.delete(", "bookshelf/BookShelfService.java");
    }

    @Test
    void userPackageDoesNotMentionLocation() throws IOException {
        List<String> hits = new ArrayList<>();
        for (Path p : sources()) {
            if (norm(p).contains("/backend/user/") && read(p).toLowerCase().contains("location")) {
                hits.add(norm(p));
            }
        }
        assertTrue(hits.isEmpty(), "user/ must not mention location: " + hits);
    }

    @Test
    void locationPackageDoesNotMentionUserRepository() throws IOException {
        List<String> hits = new ArrayList<>();
        for (Path p : sources()) {
            if (norm(p).contains("/backend/location/") && read(p).contains("UserRepository")) {
                hits.add(norm(p));
            }
        }
        assertTrue(hits.isEmpty(), "location/ must not mention UserRepository: " + hits);
    }

    @Test
    void userPackageDoesNotDependOnLocationPackage() throws IOException {
        List<String> hits = new ArrayList<>();
        for (Path p : sources()) {
            if (norm(p).contains("/backend/user/")
                    && read(p).contains("com.shelfshare.backend.location")) {
                hits.add(norm(p));
            }
        }
        assertTrue(hits.isEmpty(), "user/ must not depend on location/: " + hits);
    }

    @Test
    void onlyLocationServiceSetsTheFeaturedAddress() throws IOException {
        assertOnlyIn("setFeaturedAddressId(",
                "location/LocationService.java", "user/UserService.java", "user/User.java");
    }

    @Test
    void onlyUserServiceSetsCredentials() throws IOException {
        assertOnlyIn("setCredentials(", "user/UserService.java", "user/User.java");
    }

    @Test
    void onlySignupServiceEncodesPasswords() throws IOException {
        assertOnlyIn("passwordEncoder.encode(", "auth/SignupService.java");
    }
}