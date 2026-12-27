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
    void onlySignupAndPasswordServiceEncodePasswords() throws IOException {
        assertOnlyIn("passwordEncoder.encode(", "auth/SignupService.java", "auth/PasswordService.java",
                "auth/DemoAccountService.java");
    }

    @Test
    void onlyPasswordServiceReplacesPasswordHashes() throws IOException {
        assertOnlyIn("replacePasswordHash(", "auth/PasswordService.java", "user/UserService.java", "user/User.java");
    }

    @Test
    void publicReadQueriesFilterOnActiveAccountStatus() throws IOException {
        for (String file : new String[] { "user/UserRepository.java", "shelf/ShelfRepository.java",
                "book/BookRepository.java", "discover/DiscoverRepository.java" }) {
            Path path = MAIN.resolve("com/shelfshare/backend/" + file);
            assertTrue(Files.exists(path), file + " not found (renamed or moved? update this test)");
            assertTrue(read(path).contains("AccountStatus.ACTIVE"),
                    file + " must filter public reads on AccountStatus.ACTIVE");
        }
    }

    @Test
    void discoverFiltersTheStatusInBothThePageAndTheCountQuery() throws IOException {
        Path path = MAIN.resolve("com/shelfshare/backend/discover/DiscoverRepository.java");
        String text = read(path);
        // pageCards (page + count) = 2, plus DISCOVER_BOOKS_FILTER shared by both book
        // queries = 1
        int occurrences = text.split(java.util.regex.Pattern.quote("AccountStatus.ACTIVE"), -1).length - 1;
        assertTrue(occurrences >= 3,
                "DiscoverRepository must filter on AccountStatus.ACTIVE in pageCards (page AND count) and DISCOVER_BOOKS_FILTER");
        int open = text.split(java.util.regex.Pattern.quote("openLibrary = true"), -1).length - 1;
        assertTrue(open >= 3, "DiscoverRepository must filter on openLibrary = true in every query");
    }

    @Test
    void discoverBookQueriesAreBuiltFromOneSharedFilter() throws IOException {
        String text = read(MAIN.resolve("com/shelfshare/backend/discover/DiscoverRepository.java"));
        assertTrue(text.contains("\"SELECT b.id \" + DISCOVER_BOOKS_FILTER"), "page query must use the shared filter");
        assertTrue(text.contains("\"SELECT COUNT(b) \" + DISCOVER_BOOKS_FILTER"),
                "count query must use the shared filter");
        assertTrue(text.contains("o.id <> :viewerId"), "the caller's own books must be excluded");
    }

    @Test
    void discoverPackageDoesNotUseBookRepository() throws IOException {
        for (Path p : sources()) {
            if (norm(p).contains("/backend/discover/")) {
                assertTrue(!read(p).contains("BookRepository"),
                        "discover/ must reach book data through BookService: " + norm(p));
            }
        }
    }

    @Test
    void claimPackageDoesNotUseForeignRepositories() throws IOException {
        for (Path p : sources()) {
            if (!norm(p).contains("/backend/claim/"))
                continue;
            String code = read(p);
            assertTrue(!code.contains("BookRepository"),
                    "claim/ must not use BookRepository");
            assertTrue(!code.contains("UserRepository"),
                    "claim/ must not use UserRepository");
            assertTrue(!code.contains("ShelfRepository"),
                    "claim/ must not use ShelfRepository");
        }
    }

    @Test
    void onlyClaimServiceMarksBooksAsDisplay() throws IOException {
        assertOnlyIn("bookService.markAsDisplay(", "claim/ClaimService.java");
    }

    @Test
    void onlySampleLibraryCreatesShelvesForAnotherOwner() throws IOException {
        assertOnlyIn("createShelfFor(", "shelf/ShelfService.java", "demo/SampleLibrary.java");
    }

    @Test
    void onlySampleLibraryCreatesBooksForAnotherOwner() throws IOException {
        assertOnlyIn("createBookOnShelfFor(", "bookshelf/BookShelfService.java", "demo/SampleLibrary.java");
    }
}