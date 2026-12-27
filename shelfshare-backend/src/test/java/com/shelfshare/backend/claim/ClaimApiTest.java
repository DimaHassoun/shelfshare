package com.shelfshare.backend.claim;

import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import com.shelfshare.backend.mail.EmailMessage;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.location.Location;
import com.shelfshare.backend.location.LocationRepository;
import com.shelfshare.backend.shelf.Shelf;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.HandoffMethod;
import com.shelfshare.backend.user.User;

class ClaimApiTest extends AbstractIntegrationTest {
    private static final int REPEATS = 20;

    @Autowired
    private ClaimRepository claimRepository;
    @Autowired
    private LocationRepository locationRepository;

    private final ExecutorService executor = Executors.newFixedThreadPool(2);

    @AfterEach
    void stopExecutor() {
        executor.shutdownNow();
    }

    /*
     * Emails are async: one from an earlier test can arrive late, so look only at
     * this recipient.
     */
    private List<EmailMessage> emailsTo(User user) {
        return emailSender.sent().stream()
                .filter(m -> m.to().equals(user.getUsername() + "@example.com"))
                .toList();
    }

    @Test
    void happyPathCreatesAndAcceptsARequest() throws Exception {
        User owner = setOpenOwner("owner");
        User requester = setEmail("requester");
        Book book = requestableBook(owner, "Happy");

        MvcResult create = asUser(requester, () -> post("/api/books/" + book.getId() + "/requests"));
        assertThat(create.getResponse().getStatus()).isEqualTo(201);
        assertThat(create.getResponse().getContentAsString()).isEmpty();

        String claimId = claimId(book);
        MvcResult accept = asUser(owner, () -> post("/api/requests/" + claimId + "/accept"));
        assertThat(accept.getResponse().getStatus()).isEqualTo(204);
        assertThat(jdbc.queryForObject("SELECT status FROM books WHERE id = ?", String.class, book.getId()))
                .isEqualTo("DISPLAY");
        assertThat(jdbc.queryForObject("SELECT price IS NULL FROM books WHERE id = ?", Boolean.class, book.getId()))
                .isTrue();
        assertThat(count("SELECT COUNT(*) FROM book_requests WHERE book_id = ?", book.getId())).isZero();
    }

    @Test
    void ownBookGivesOwnBookCode() throws Exception {
        User owner = setOpenOwner("owner");
        Book book = requestableBook(owner, "Own");
        assertConflict(owner, book, ErrorCodes.OWN_BOOK);
    }

    @Test
    void displayBookGivesNotRequestableCode() throws Exception {
        User owner = setOpenOwner("owner");
        User requester = setEmail("requester");
        Shelf shelf = createShelf(owner, "Display shelf");
        Book book = createBookOn(owner, shelf, "Display");

        assertConflict(requester, book, ErrorCodes.BOOK_NOT_REQUESTABLE);
    }

    @Test
    void duplicateAndCapGiveTheirConflictCodes() throws Exception {
        User owner = setOpenOwner("owner");
        User requester = setEmail("requester");
        Book duplicate = requestableBook(owner, "Duplicate");
        MvcResult duplicateCreate = asUser(requester,
                () -> post("/api/books/" + duplicate.getId() + "/requests"));
        assertThat(duplicateCreate.getResponse().getStatus()).isEqualTo(201);
        assertConflict(requester, duplicate, ErrorCodes.ALREADY_REQUESTED);

        User owner2 = setOpenOwner("owner2");
        User capRequester = setEmail("cap requester");
        Shelf shelf = createShelf(owner2, "Cap shelf");
        for (int i = 0; i < ClaimService.REQUEST_LIMIT; i++) {
            Book b = createRequestable(owner2, shelf, "Cap " + i);
            MvcResult created = asUser(capRequester,
                    () -> post("/api/books/" + b.getId() + "/requests"));
            assertThat(created.getResponse().getStatus()).isEqualTo(201);
        }
        Book extra = requestableBook(owner2, "Extra");
        assertConflict(capRequester, extra, ErrorCodes.REQUEST_LIMIT);
    }

    @Test
    void closedLibraryLooksLikeMissingBook() throws Exception {
        User owner = createUser("closed");
        User requester = setEmail("requester");
        Shelf shelf = createShelf(owner, "Closed");
        Book closed = createRequestable(owner, shelf, "Closed book");
        String random = newId();

        MvcResult hidden = asUser(requester, () -> post("/api/books/" + closed.getId() + "/requests"));
        MvcResult missing = asUser(requester, () -> post("/api/books/" + random + "/requests"));

        assertThat(hidden.getResponse().getStatus()).isEqualTo(404);
        assertThat(missing.getResponse().getStatus()).isEqualTo(404);
        assertThat(body(hidden).replace(closed.getId(), "<id>"))
                .isEqualTo(body(missing).replace(random, "<id>"));
        assertThat(count("SELECT COUNT(*) FROM book_requests WHERE book_id = ?", closed.getId())).isZero();
    }

    @Test
    void incomingShowsOnlyOwnedBooksAndHidesPendingDeletions() throws Exception {
        User owner = setOpenOwner("owner");
        User activeRequester = setEmail("active");
        User pendingRequester = setEmail("pending");
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = NOW() "
                + "WHERE id = ?", pendingRequester.getId());
        Shelf ownerShelf = createShelf(owner, "Owner shelf");
        Book activeBook = createRequestable(owner, ownerShelf, "Zulu");
        claimRepository.saveAndFlush(new Claim(activeBook, activeRequester));
        claimRepository.saveAndFlush(new Claim(activeBook, pendingRequester));

        User other = setOpenOwner("other");
        Shelf otherShelf = createShelf(other, "Other shelf");
        Book otherBook = createRequestable(other, otherShelf, "Other");
        claimRepository.saveAndFlush(new Claim(otherBook, activeRequester));

        MvcResult result = asUser(owner, () -> get("/api/requests/incoming"));
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        String body = body(result);
        assertThat(body).contains(activeRequester.getUsername());
        assertThat(body).doesNotContain(pendingRequester.getUsername());
        assertThat(body).contains("Zulu");
        assertThat(body).doesNotContain("Other");
    }

    @Test
    void incomingSizeOneHasTwoActiveClaimsTotalWithPendingHidden() throws Exception {
        User owner = setOpenOwner("owner paging");
        User active1 = setEmail("active paging 1");
        User active2 = setEmail("active paging 2");
        User pending = setEmail("pending paging");
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = NOW() "
                + "WHERE id = ?", pending.getId());
        Shelf shelf = createShelf(owner, "Paging shelf");
        Book book1 = createRequestable(owner, shelf, "Paging 1");
        Book book2 = createRequestable(owner, shelf, "Paging 2");
        claimRepository.saveAndFlush(new Claim(book1, active1));
        claimRepository.saveAndFlush(new Claim(book1, active2));
        claimRepository.saveAndFlush(new Claim(book2, pending));

        MvcResult result = asUser(owner,
                () -> get("/api/requests/incoming?page=0&size=1"));
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        String body = body(result);
        assertThat(com.jayway.jsonpath.JsonPath.<Number>read(body, "$.total").intValue()).isEqualTo(2);
        assertThat(com.jayway.jsonpath.JsonPath.<java.util.List<?>>read(body, "$.items")).hasSize(1);
    }

    @Test
    void foreignAcceptLooksLikeMissingAndChangesNothing() throws Exception {
        User owner = setOpenOwner("owner");
        User requester = setEmail("requester");
        User foreign = setOpenOwner("foreign");
        Book book = requestableBook(owner, "Foreign");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));
        String before = snapshot(book);

        MvcResult foreignResult = asUser(foreign, () -> post("/api/requests/" + claim.getId() + "/accept"));
        MvcResult randomResult = asUser(foreign,
                () -> post("/api/requests/" + newId() + "/accept"));

        assertThat(foreignResult.getResponse().getStatus()).isEqualTo(404);
        assertThat(randomResult.getResponse().getStatus()).isEqualTo(404);
        assertThat(snapshot(book)).isEqualTo(before);
        assertThat(count("SELECT COUNT(*) FROM book_requests WHERE id = ?", claim.getId())).isEqualTo(1);
    }

    @Test
    void acceptingPendingDeletionRequesterGives404() throws Exception {
        User owner = setOpenOwner("owner pending");
        User pending = setEmail("pending requester");
        jdbc.update("UPDATE users SET account_status = 'PENDING_DELETION', deletion_requested_at = NOW() "
                + "WHERE id = ?", pending.getId());
        Book book = requestableBook(owner, "Pending accept");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, pending));
        String before = snapshot(book);

        MvcResult result = asUser(owner,
                () -> post("/api/requests/" + claim.getId() + "/accept"));

        assertThat(result.getResponse().getStatus()).isEqualTo(404);
        assertThat(snapshot(book)).isEqualTo(before);
        await().during(500, MILLISECONDS).atMost(2, SECONDS)
                .untilAsserted(() -> assertThat(emailsTo(pending)).isEmpty());
    }

    @Test
    void acceptClearsClaimAndSecondAcceptAndDisplayAcceptHaveExpectedOutcomes() throws Exception {
        User owner = setOpenOwner("owner");
        User requester = setEmail("requester");
        Book book = requestableBook(owner, "Accept");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));

        MvcResult first = asUser(owner, () -> post("/api/requests/" + claim.getId() + "/accept"));
        assertThat(first.getResponse().getStatus()).isEqualTo(204);
        assertThat(count("SELECT COUNT(*) FROM book_requests WHERE book_id = ?", book.getId())).isZero();
        assertThat(jdbc.queryForObject("SELECT status FROM books WHERE id = ?", String.class, book.getId()))
                .isEqualTo("DISPLAY");
        assertThat(jdbc.queryForObject("SELECT price IS NULL FROM books WHERE id = ?", Boolean.class, book.getId()))
                .isTrue();

        MvcResult second = asUser(owner, () -> post("/api/requests/" + claim.getId() + "/accept"));
        assertThat(second.getResponse().getStatus()).isEqualTo(404);

        Claim displayClaim = claimRepository.saveAndFlush(new Claim(book, requester));
        MvcResult display = asUser(owner, () -> post("/api/requests/" + displayClaim.getId() + "/accept"));
        assertThat(display.getResponse().getStatus()).isEqualTo(409);
        assertThat(errorCode(display)).isEqualTo(ErrorCodes.BOOK_NOT_REQUESTABLE);
    }

    @RepeatedTest(REPEATS)
    void twoAcceptsGiveOneSuccessAndOne404() throws Exception {
        User owner = setOpenOwner("race owner");
        User requester = setEmail("race requester");
        Book book = requestableBook(owner, "Race accept");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));

        List<Integer> statuses = raceAsSameOwner(owner,
                () -> post("/api/requests/" + claim.getId() + "/accept"),
                () -> post("/api/requests/" + claim.getId() + "/accept"));

        assertThat(statuses).containsExactlyInAnyOrder(204, 404);
        assertThat(count("SELECT COUNT(*) FROM book_requests WHERE book_id = ?", book.getId())).isZero();
    }

    @RepeatedTest(REPEATS)
    void createAgainstAcceptLeavesNoClaimOnTheBook() throws Exception {
        User owner = setOpenOwner("owner race");
        User requester = setEmail("requester race");
        User third = setEmail("third race");
        Book book = requestableBook(owner, "Create accept race");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));

        CyclicBarrier start = new CyclicBarrier(2);
        Future<MvcResult> createResult = executor.submit(() -> asUser(third, () -> {
            start.await(10, SECONDS);
            return post("/api/books/" + book.getId() + "/requests");
        }));
        Future<Integer> acceptStatus = executor.submit(() -> asUserStatus(owner, () -> {
            start.await(10, SECONDS);
            return post("/api/requests/" + claim.getId() + "/accept").getResponse().getStatus();
        }));

        MvcResult createResponse = createResult.get(30, SECONDS);
        int acceptedStatus = acceptStatus.get(30, SECONDS);
        int createStatus = createResponse.getResponse().getStatus();
        assertThat(createStatus).isIn(201, 409);
        assertThat(acceptedStatus).isEqualTo(204);
        if (createStatus == 409) {
            assertThat(errorCode(createResponse)).isEqualTo(ErrorCodes.BOOK_NOT_REQUESTABLE);
        }
        assertThat(count("SELECT COUNT(*) FROM book_requests WHERE book_id = ?", book.getId())).isZero();
    }

    @RepeatedTest(REPEATS)
    void twoUsersRequestEachOthersBooksAtOnceBothSucceed() throws Exception {
        User a = setOpenOwner("a race");
        User b = setOpenOwner("b race");
        Book bookA = requestableBook(a, "A race");
        Book bookB = requestableBook(b, "B race");

        List<Integer> statuses = raceUsers(a, b,
                () -> post("/api/books/" + bookB.getId() + "/requests"),
                () -> post("/api/books/" + bookA.getId() + "/requests"));

        assertThat(statuses).containsExactly(201, 201);
        assertThat(count("SELECT COUNT(*) FROM book_requests WHERE book_id IN (?, ?)",
                bookA.getId(), bookB.getId())).isEqualTo(2);
    }

    @Test
    void acceptedRequestEmailUsesOnlySharedPrivacyFields() throws Exception {
        User owner = setOpenOwner("owner email");
        User requester = setEmail("requester email");
        jdbc.update("UPDATE users SET preferred_handoff = ?, instagram_handle = ?, shares_instagram = TRUE "
                + "WHERE id = ?", HandoffMethod.MEET_NEARBY.name(), "shared_handle", owner.getId());
        Location address = locationRepository.save(
                new Location(owner, findCityByNameEn("Haifa"), "Never Return This Street", "12", "3"));
        jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", address.getId(), owner.getId());

        Book book = requestableBook(owner, "Email Title");
        jdbc.update("UPDATE users SET preferred_handoff = ?, instagram_handle = ?, shares_instagram = TRUE "
                + "WHERE id = ?", HandoffMethod.MESSAGE_ME_FIRST.name(), "private_unshared", requester.getId());

        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));
        MvcResult accepted = asUser(owner, () -> post("/api/requests/" + claim.getId() + "/accept"));
        assertThat(accepted.getResponse().getStatus()).isEqualTo(204);

        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailsTo(requester)).hasSize(1));
        var message = emailsTo(requester).getFirst();
        assertThat(message.to()).isEqualTo(requester.getUsername() + "@example.com");
        assertThat(message.body()).contains("Email Title");
        assertThat(message.body()).contains("Author");
        assertThat(message.body()).contains(owner.getUsername());
        assertThat(message.body()).contains("shared_handle");
        assertThat(message.body()).contains("Meet nearby");
        assertThat(message.body()).contains("Haifa");
        assertThat(message.body()).contains("\u05d7\u05d9\u05e4\u05d4");
        assertThat(message.body()).doesNotContain("Never Return This Street");
        assertThat(message.body()).doesNotContain("private_unshared");
        assertThat(message.body()).doesNotContain(owner.getUsername() + "@example.com");
        assertThat(message.body()).doesNotContain(requester.getUsername() + "@example.com");
    }

    @Test
    void foreignAcceptSendsNoEmail() throws Exception {
        User owner = setOpenOwner("owner foreign email");
        User requester = setEmail("requester foreign email");
        User foreign = setOpenOwner("foreign email");
        jdbc.update("UPDATE users SET preferred_handoff = ?, instagram_handle = ?, shares_instagram = FALSE "
                + "WHERE id = ?", HandoffMethod.PICKUP_FROM_MY_LIBRARY.name(), "foreign_hidden", owner.getId());
        Location address = locationRepository.save(
                new Location(owner, findCityByNameEn("Haifa"), "Hidden Street", null, null));
        jdbc.update("UPDATE users SET featured_address_id = ?, is_open_library = FALSE WHERE id = ?",
                address.getId(), owner.getId());
        Book book = requestableBook(owner, "Foreign email");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));

        MvcResult refused = asUser(foreign,
                () -> post("/api/requests/" + claim.getId() + "/accept"));
        assertThat(refused.getResponse().getStatus()).isEqualTo(404);
        await().during(500, MILLISECONDS).atMost(2, SECONDS)
                .untilAsserted(() -> assertThat(emailsTo(requester)).isEmpty());
    }

    @Test
    void openLibraryWithInstagramUnsharedIncludesCityAndHandoff() throws Exception {
        User owner = setOpenOwner("owner no instagram");
        User requester = setEmail("requester no instagram");
        Location address = locationRepository.save(
                new Location(owner, findCityByNameEn("Haifa"), "Open Street", null, null));
        jdbc.update("UPDATE users SET featured_address_id = ?, preferred_handoff = ?, "
                + "instagram_handle = ?, shares_instagram = FALSE WHERE id = ?",
                address.getId(), HandoffMethod.MEET_NEARBY.name(), "hidden_handle", owner.getId());
        Book book = requestableBook(owner, "Open email");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));

        MvcResult accepted = asUser(owner, () -> post("/api/requests/" + claim.getId() + "/accept"));
        assertThat(accepted.getResponse().getStatus()).isEqualTo(204);

        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailsTo(requester)).hasSize(1));
        String body = emailsTo(requester).getFirst().body();
        assertThat(body).doesNotContain("hidden_handle");
        assertThat(body).contains("Meet nearby");
        assertThat(body).contains("Haifa");
        assertThat(body).contains("\u05d7\u05d9\u05e4\u05d4");
        assertThat(body).doesNotContain("Open Street");
    }

    @Test
    void closedLibraryWithInstagramSharedHidesAllPrivacyFields() throws Exception {
        User owner = setOpenOwner("owner closed instagram");
        User requester = setEmail("requester closed instagram");
        Location address = locationRepository.save(
                new Location(owner, findCityByNameEn("Haifa"), "Closed Street", null, null));
        jdbc.update("UPDATE users SET featured_address_id = ?, preferred_handoff = ?, "
                + "instagram_handle = ?, shares_instagram = TRUE, is_open_library = FALSE WHERE id = ?",
                address.getId(), HandoffMethod.MESSAGE_ME_FIRST.name(), "closed_handle", owner.getId());
        Book book = requestableBook(owner, "Closed email");
        Claim claim = claimRepository.saveAndFlush(new Claim(book, requester));

        MvcResult accepted = asUser(owner, () -> post("/api/requests/" + claim.getId() + "/accept"));
        assertThat(accepted.getResponse().getStatus()).isEqualTo(204);

        await().atMost(5, SECONDS).untilAsserted(() -> assertThat(emailsTo(requester)).hasSize(1));
        String body = emailsTo(requester).getFirst().body();
        assertThat(body).doesNotContain("closed_handle");
        assertThat(body).doesNotContain("Message me first");
        assertThat(body).doesNotContain("Haifa");
        assertThat(body).doesNotContain("\u05d7\u05d9\u05e4\u05d4");
        assertThat(body).doesNotContain("Closed Street");
    }

    private User setOpenOwner(String prefix) {
        User user = setEmail(prefix);
        jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", user.getId());
        return user;
    }

    private User setEmail(String prefix) {
        User user = createUser(prefix);
        jdbc.update("UPDATE users SET email = ?, password_hash = ? WHERE id = ?",
                user.getUsername() + "@example.com", "test-hash", user.getId());
        return user;
    }

    private Book requestableBook(User owner, String title) {
        Shelf shelf = createShelf(owner, title + " shelf");
        return createRequestable(owner, shelf, title);
    }

    private Book createRequestable(User owner, Shelf shelf, String title) {
        Book book = createBookOn(owner, shelf, title);
        jdbc.update("UPDATE books SET status = 'FOR_SALE', price = 10.00 WHERE id = ?", book.getId());
        book = bookRepository.findById(book.getId()).orElseThrow();
        return book;
    }

    private void assertConflict(User requester, Book book, String code) throws Exception {
        MvcResult result = asUser(requester, () -> post("/api/books/" + book.getId() + "/requests"));
        assertThat(result.getResponse().getStatus()).isEqualTo(409);
        assertThat(errorCode(result)).isEqualTo(code);
    }

    private String claimId(Book book) {
        return jdbc.queryForObject("SELECT id FROM book_requests WHERE book_id = ?",
                String.class, book.getId());
    }

    private String snapshot(Book book) {
        return jdbc.queryForList("SELECT id, status, price FROM books WHERE id = ?", book.getId())
                + "|" + jdbc.queryForList("SELECT id, book_id, requester_id FROM book_requests "
                        + "WHERE book_id = ?", book.getId());
    }

    private String errorCode(MvcResult result) throws Exception {
        return com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), "$.code");
    }

    private long count(String sql, Object... args) {
        Long value = jdbc.queryForObject(sql, Long.class, args);
        return value == null ? 0 : value;
    }

    private MvcResult asUser(User user, Callable<MvcResult> call) throws Exception {
        currentUser.set(user.getId());
        try {
            return call.call();
        } finally {
            currentUser.clear();
        }
    }

    private Integer asUserStatus(User user, Callable<Integer> call) throws Exception {
        currentUser.set(user.getId());
        try {
            return call.call();
        } finally {
            currentUser.clear();
        }
    }

    private List<Integer> raceAsSameOwner(User owner, Callable<MvcResult> first, Callable<MvcResult> second)
            throws Exception {
        return raceUsers(owner, owner, first, second);
    }

    private List<Integer> raceUsers(User firstUser, User secondUser,
            Callable<MvcResult> first, Callable<MvcResult> second) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        Future<Integer> f1 = executor.submit(() -> asUserStatus(firstUser, () -> {
            start.await(10, SECONDS);
            return first.call().getResponse().getStatus();
        }));
        Future<Integer> f2 = executor.submit(() -> asUserStatus(secondUser, () -> {
            start.await(10, SECONDS);
            return second.call().getResponse().getStatus();
        }));
        return List.of(f1.get(30, SECONDS), f2.get(30, SECONDS));
    }

    private MvcResult post(String url) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.post(url).contentType(MediaType.APPLICATION_JSON)).andReturn();
    }

    private MvcResult get(String url) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(url)).andReturn();
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }
}
