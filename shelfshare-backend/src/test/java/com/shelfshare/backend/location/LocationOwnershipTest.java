package com.shelfshare.backend.location;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static org.junit.jupiter.api.Assertions.assertThrows;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import java.util.concurrent.TimeoutException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.DefaultTransactionDefinition;

import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

/*
 * A is always the caller. B owns the target of each attack.
 * Every denied request must give 404, look exactly like a request for a random
 * id, and change nothing (locations and featured_address_id are in the snapshot).
 */
class LocationOwnershipTest extends AbstractIntegrationTest {

    private static final int REPEATS = 20;

    @Autowired
    private PlatformTransactionManager txManager;

    @Autowired
    private LocationRepository locationRepository;

    private final ExecutorService executor = Executors.newFixedThreadPool(2);

    private User userA;
    private User userB;
    private Location locA;
    private Location locB;

    @BeforeEach
    void createLocationData() {
        userA = createUser("a");
        userB = createUser("b");
        locA = saveLocation(userA, "Tel Aviv - Yafo", "Dizengoff");
        locB = saveLocation(userB, "Jerusalem", "Jaffa");
        currentUser.set(userA.getId());
    }

    @AfterEach
    void stopExecutor() {
        executor.shutdownNow();
    }

    @FunctionalInterface
    private interface Call {
        MvcResult run() throws Exception;
    }

    // ---------- attacks: same 404 as a missing id, nothing written ----------

    @Test
    void aCannotSetBsLocationAsPublic() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(locB.getId(), random,
                () -> setPublic(locB.getId()),
                () -> setPublic(random));
        assertThat(featuredOf(userA)).isNull();
    }

    @Test
    void aCannotDeleteBsLocation() throws Exception {
        String random = newId();
        assertDeniedLikeMissing(locB.getId(), random,
                () -> deleteLocation(locB.getId()),
                () -> deleteLocation(random));
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE id = ?", locB.getId())).isEqualTo(1);
    }

    @Test
    void aListContainsOnlyAsLocations() throws Exception {
        MvcResult result = list();

        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        String body = result.getResponse().getContentAsString();
        assertThat(body).contains(locA.getId());
        assertThat(body).doesNotContain(locB.getId());
    }

    // ---------- pointer behaviour ----------

    @Test
    void deletingTheFeaturedLocationClearsThePointer() throws Exception {
        assertThat(setPublic(locA.getId()).getResponse().getStatus()).isEqualTo(204);
        assertThat(featuredOf(userA)).isEqualTo(locA.getId());

        assertThat(deleteLocation(locA.getId()).getResponse().getStatus()).isEqualTo(204);

        assertThat(featuredOf(userA)).isNull();
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE id = ?", locA.getId())).isZero();
    }

    /*
     * The DB backstop on its own: no Java code runs, so only ON DELETE SET NULL can
     * clear the pointer.
     */
    @Test
    void rawSqlDeleteOfTheLocationClearsThePointer() throws Exception {
        assertThat(setPublic(locA.getId()).getResponse().getStatus()).isEqualTo(204);
        assertThat(featuredOf(userA)).isEqualTo(locA.getId());

        jdbc.update("DELETE FROM pickup_addresses WHERE id = ?", locA.getId());

        assertThat(featuredOf(userA)).isNull();
    }

    /* Q1: the literal /public route wins over /{id}; a non-UUID id gives 400. */
    @Test
    void deletePublicIsNotCapturedByTheIdRoute() throws Exception {
        assertThat(setPublic(locA.getId()).getResponse().getStatus()).isEqualTo(204);

        assertThat(clearPublic().getResponse().getStatus()).isEqualTo(204);

        assertThat(featuredOf(userA)).isNull();
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE id = ?", locA.getId())).isEqualTo(1);
        assertThat(deleteLocation("not-a-uuid").getResponse().getStatus()).isEqualTo(400);
    }

    // ---------- request validation ----------

    @Test
    void extraOwnerIdFieldGives400AndWritesNothing() throws Exception {
        String before = snapshot();
        String json = """
                {"cityCode":%d,"street":"Herzl","ownerId":"%s"}
                """.formatted(findCityByNameEn("Haifa").getCode(), userB.getId());

        MvcResult result = post(json);

        assertThat(result.getResponse().getStatus()).isEqualTo(400);
        assertThat(snapshot()).isEqualTo(before);
    }

    @Test
    void streetOnlyGive400() throws Exception {
        assertThat(post("{\"street\":\"Herzl\"}").getResponse().getStatus()).isEqualTo(400);
        
    }

    @Test
    void cityOnlyGive201() throws Exception {
        MvcResult cityOnly = post("{\"cityCode\":" + findCityByNameEn("Haifa").getCode() + "}");
        assertThat(cityOnly.getResponse().getStatus()).isEqualTo(201);
        assertThat(cityOnly.getResponse().getContentAsString()).contains("\"street\":null");

        assertThat(post("{\"cityCode\":" + findCityByNameEn("Haifa").getCode()
                + ",\"houseNum\":\"12\"}").getResponse().getStatus()).isEqualTo(400);
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE owner_id = ?", userA.getId()))
                .isEqualTo(2);
    }

    
        @Test
    void cityWithHouseNumApartmentNumAndNoStreetGive400() throws Exception {
        assertThat(post("{\"cityCode\":" + findCityByNameEn("Haifa").getCode()
                + ",\"houseNum\":\"12\"}").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void tooLongHouseNumberGives400() throws Exception {
        String before = snapshot();
        String json = """
                {"cityCode":%d,"street":"Herzl","houseNum":"12345678901"}
                """.formatted(findCityByNameEn("Haifa").getCode());

        assertThat(post(json).getResponse().getStatus()).isEqualTo(400);
        assertThat(snapshot()).isEqualTo(before);
    }

    @Test
    void blankHouseAndApartmentAreStoredAsNull() throws Exception {
        String json = """
                {"cityCode":%d,"street":"Herzl","houseNum":"   ","apartmentNum":""}
                """.formatted(findCityByNameEn("Haifa").getCode());

        MvcResult result = post(json);

        assertThat(result.getResponse().getStatus()).isEqualTo(201);
        String header = result.getResponse().getHeader("Location");
        String id = header.substring(header.lastIndexOf('/') + 1);
        assertThat(jdbc.queryForObject("SELECT house_num FROM pickup_addresses WHERE id = ?", String.class, id))
                .isNull();
        assertThat(jdbc.queryForObject("SELECT apartment_num FROM pickup_addresses WHERE id = ?", String.class, id))
                .isNull();
    }

    // ---------- positive control and the cap ----------

    @Test
    void aCanCreateALocation() throws Exception {
        MvcResult result = post(locationJson());

        assertThat(result.getResponse().getStatus()).isEqualTo(201);
        assertThat(result.getResponse().getHeader("Location")).startsWith("/api/locations/");
        assertThat(result.getResponse().getContentAsString()).contains("\"houseNum\":\"12\"");
    }

    @Test
    void exactlyTheCapSucceedsAndOneMoreGives409() throws Exception {
        User c = createUser("c");
        currentUser.set(c.getId());

        for (int i = 0; i < LocationService.MAX_LOCATION; i++) {
            assertThat(post(locationJson()).getResponse().getStatus()).isEqualTo(201);
        }
        MvcResult over = post(locationJson());

        assertThat(over.getResponse().getStatus()).isEqualTo(409);
        assertThat(over.getResponse().getContentAsString()).contains(LocationService.MSG_LOCATION_LIMIT);
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE owner_id = ?", c.getId()))
                .isEqualTo(LocationService.MAX_LOCATION);
    }

    // ---------- races ----------

    /*
     * statuses = [setPublic(L), delete(L)], same user.
     * Allowed: [404, 204] (delete first, set finds no row)
     * or [204, 204] (set first, delete clears the pointer and removes the row).
     * Never a 503 (deadlock) or a 500.
     */
    @RepeatedTest(REPEATS)
    void setPublicAgainstDeleteOfTheSameLocation() throws Exception {
        User owner = createUser("r");
        Location loc = saveLocation(owner, "Haifa", "Herzl");

        List<Integer> statuses = race(owner,
                () -> setPublic(loc.getId()),
                () -> deleteLocation(loc.getId()));

        boolean deleteFirst = statuses.equals(List.of(404, 204));
        boolean setFirst = statuses.equals(List.of(204, 204));
        assertThat(deleteFirst || setFirst).as("statuses=" + statuses).isTrue();
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE id = ?", loc.getId())).isZero();
        assertThat(featuredOf(owner)).isNull();
    }

    /*
     * One slot left, two creates at once: exactly one 201 and one 409, never over
     * the cap.
     */
    @RepeatedTest(REPEATS)
    void twoCreatesWithOneSlotLeftGiveOne201AndOne409() throws Exception {
        User owner = createUser("cap");
        for (int i = 0; i < LocationService.MAX_LOCATION - 1; i++) {
            saveLocation(owner, "Haifa", "Herzl " + i);
        }

        List<Integer> statuses = race(owner,
                () -> post(locationJson()),
                () -> post(locationJson()));

        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE owner_id = ?", owner.getId()))
                .isEqualTo(LocationService.MAX_LOCATION);
    }

    /*
     * Deterministic: while the user row is locked, delete must wait (it takes the
     * user lock first).
     */
    @Test
    void deleteWaitsForTheUserRowLockThenSucceeds() throws Exception {
        User owner = createUser("w");
        Location loc = saveLocation(owner, "Haifa", "Herzl");

        TransactionStatus holder = txManager.getTransaction(new DefaultTransactionDefinition());
        try {
            jdbc.queryForObject("SELECT id FROM users WHERE id = ? FOR UPDATE", String.class, owner.getId());
        } catch (RuntimeException e) {
            txManager.rollback(holder);
            throw e;
        }
        Future<MvcResult> pending = executor.submit(() -> asUser(owner, () -> deleteLocation(loc.getId())));
        try {
            assertThrows(TimeoutException.class, () -> pending.get(500, MILLISECONDS));
        } finally {
            txManager.commit(holder);
        }

        assertThat(pending.get(5, SECONDS).getResponse().getStatus()).isEqualTo(204);
        assertThat(count("SELECT COUNT(*) FROM pickup_addresses WHERE id = ?", loc.getId())).isZero();
    }

    // ---------- helpers ----------

    private Location saveLocation(User owner, String city, String street) {
        City cityEntity = findCityByNameEn(city);
        return locationRepository.save(new Location(owner, cityEntity, street, null, null));
    }

    private void assertDeniedLikeMissing(String foreignId, String randomId,
            Call foreign, Call missing) throws Exception {
        String before = snapshot();

        MvcResult foreignResult = foreign.run();
        MvcResult missingResult = missing.run();

        assertThat(foreignResult.getResponse().getStatus()).isEqualTo(404);
        assertThat(missingResult.getResponse().getStatus()).isEqualTo(404);
        assertThat(body(foreignResult).replace(foreignId, "<id>"))
                .isEqualTo(body(missingResult).replace(randomId, "<id>"));
        assertThat(snapshot()).isEqualTo(before);
    }

    /* Every location row of A and B plus both featured pointers, as one string. */
    private String snapshot() {
        String a = userA.getId();
        String b = userB.getId();
        return jdbc.queryForList(
                "SELECT id, owner_id, city_code, street, house_num, apartment_num "
                        + "FROM pickup_addresses WHERE owner_id IN (?, ?) ORDER BY id",
                a, b)
                + "|"
                + jdbc.queryForList(
                        "SELECT id, featured_address_id FROM users WHERE id IN (?, ?) ORDER BY id", a, b);
    }

    private String featuredOf(User user) {
        return jdbc.queryForObject("SELECT featured_address_id FROM users WHERE id = ?",
                String.class, user.getId());
    }

    private long count(String sql, Object... args) {
        Long n = jdbc.queryForObject(sql, Long.class, args);
        return n == null ? 0 : n;
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    /*
     * Two threads, both acting as the owner, released together by a barrier. Result
     * order = argument order.
     */
    private List<Integer> race(User user, Call first, Call second) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        Future<Integer> f1 = executor.submit(() -> asUser(user, () -> {
            start.await(10, SECONDS);
            return first.run().getResponse().getStatus();
        }));
        Future<Integer> f2 = executor.submit(() -> asUser(user, () -> {
            start.await(10, SECONDS);
            return second.run().getResponse().getStatus();
        }));
        try {
            return List.of(
                    f1.get(30, SECONDS),
                    f2.get(30, SECONDS));
        } finally {
            if (!f1.isDone())
                f1.cancel(true);
            if (!f2.isDone())
                f2.cancel(true);
        }
    }

    private <T> T asUser(User user, Callable<T> call) throws Exception {
        currentUser.set(user.getId());
        try {
            return call.call();
        } finally {
            currentUser.clear();
        }
    }

    private MvcResult list() throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get("/api/locations")).andReturn();
    }

    private MvcResult post(String json) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.post("/api/locations")
                .contentType(MediaType.APPLICATION_JSON).content(json)).andReturn();
    }

    private String locationJson() {
        return "{\"cityCode\":" + findCityByNameEn("Haifa").getCode()
                + ",\"street\":\"Herzl\",\"houseNum\":\"12\",\"apartmentNum\":\"4\"}";
    }

    private MvcResult setPublic(String id) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put("/api/locations/{id}/public", id)).andReturn();
    }

    private MvcResult clearPublic() throws Exception {
        return mvc.perform(MockMvcRequestBuilders.delete("/api/locations/public")).andReturn();
    }

    private MvcResult deleteLocation(String id) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.delete("/api/locations/{id}", id)).andReturn();
    }
}