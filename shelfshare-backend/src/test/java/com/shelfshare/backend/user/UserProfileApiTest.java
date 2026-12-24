package com.shelfshare.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.transaction.support.TransactionTemplate;

import com.shelfshare.backend.location.Location;
import com.shelfshare.backend.location.LocationRepository;
import com.shelfshare.backend.support.AbstractIntegrationTest;

import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class UserProfileApiTest extends AbstractIntegrationTest {

        private static final String HANDLE = "reader.one";

        @Autowired
        LocationRepository locationRepository;

        @Autowired
        UserRepository usersRepository;
        @Autowired
        UserService userService;
        @Autowired
        TransactionTemplate tx;

        private User userWithPrivacy(boolean sharesInstagram) {
                User u = createUser("prof");
                u.updatePrivacy(true, HandoffMethod.MEET_NEARBY, HANDLE, sharesInstagram);
                return usersRepository.save(u);
        }

        @Test
        void publicViewOmitsHandleWhenNotShared() throws Exception {
                User u = userWithPrivacy(false);

                mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.username").value(u.getUsername()))
                                .andExpect(jsonPath("$.instagramHandle").doesNotExist())
                                .andExpect(jsonPath("$.sharesInstagram").doesNotExist())
                                .andExpect(jsonPath("$.id").doesNotExist())
                                .andExpect(jsonPath("$.featuredAddressId").doesNotExist());
        }

        @Test
        void publicViewShowsHandleWhenShared() throws Exception {
                User u = userWithPrivacy(true);

                mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.instagramHandle").value(HANDLE))
                                .andExpect(jsonPath("$.sharesInstagram").doesNotExist());
        }

        @Test
        void ownerViewHasHandleButPublicViewOfSameUserDoesNot() throws Exception {
                User u = userWithPrivacy(false);

                currentUser.set(u.getId());
                mvc.perform(get("/api/users/me"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.instagramHandle").value(HANDLE))
                                .andExpect(jsonPath("$.sharesInstagram").value(false));

                mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(jsonPath("$.instagramHandle").doesNotExist());
        }

        @Test
        void addressAppearsOnlyWhenPointerIsSet() throws Exception {
                User u = userWithPrivacy(false);
                Location loc = locationRepository.save(
                                new Location(u, findCityByNameEn("Haifa"), "Herzl", "12", "4"));

                mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(jsonPath("$.cityNameEn").doesNotExist())
                                .andExpect(jsonPath("$.street").doesNotExist());

                jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", loc.getId(), u.getId());

                mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.cityNameEn").value("Haifa"))
                                .andExpect(jsonPath("$.street").value("Herzl"))
                                .andExpect(jsonPath("$.houseNum").value("12"))
                                .andExpect(jsonPath("$.apartmentNum").value("4"));
        }

        @Test
        void emptyAddressPartsAreAbsent() throws Exception {
                User u = userWithPrivacy(false);
                Location loc = locationRepository.save(
                                new Location(u, findCityByNameEn("Haifa"), null, null, null));
                jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", loc.getId(), u.getId());

                mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(jsonPath("$.cityNameEn").value("Haifa"))
                                .andExpect(jsonPath("$.street").doesNotExist())
                                .andExpect(jsonPath("$.houseNum").doesNotExist())
                                .andExpect(jsonPath("$.apartmentNum").doesNotExist());
        }

        @Test
        void closedLibraryOmitsContactAndLocationEvenWhenIndividualSharingIsEnabled() throws Exception {
                User u = newUser();
                u.updatePrivacy(false, HandoffMethod.MEET_NEARBY, HANDLE, true);
                usersRepository.save(u);
                Location loc = locationRepository.save(
                                new Location(u, findCityByNameEn("Haifa"), "SecretStreet", "Z77Z", "Q9Q"));
                jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", loc.getId(), u.getId());

                String response = mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(status().isNotFound())
                                .andReturn().getResponse().getContentAsString();
                assertThat(response).doesNotContain(HANDLE, "Haifa", "SecretStreet", "Z77Z");
        }

        @Test
        void unknownUserGives404_withoutEchoingTheName() throws Exception {
                String name = "nobody_" + newId();
                String body = mvc.perform(get("/api/users/{n}", name))
                                .andExpect(status().isNotFound())
                                .andReturn().getResponse().getContentAsString();
                assertThat(body).doesNotContain(name);
        }

        // -----------------------------------------------------
        private User newUser() {
                return usersRepository.save(new User("u_" + UUID.randomUUID().toString().substring(0, 8)));

        }

        @Test
        void privacy_happyPath_andPublicShape() throws Exception {
                User u = newUser();
                currentUser.set(u.getId());

                mvc.perform(put("/api/users/me/privacy").contentType("application/json")
                                .content(
                                                """
                                                                {"openLibrary":true,"preferredHandoff":"NO_PREFERENCE","instagramHandle":"reader.one","sharesInstagram":false}"""))
                                .andExpect(status().isOk());

                mvc.perform(get("/api/users/" + u.getUsername()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.openLibrary").value(true))
                                .andExpect(jsonPath("$.instagramHandle").doesNotExist());
        }

        @Test
        void privacy_normalizesTheHandle() throws Exception {
                User u = newUser();
                currentUser.set(u.getId());

                mvc.perform(put("/api/users/me/privacy").contentType("application/json")
                                .content(
                                                """
                                                                {"openLibrary":true,"preferredHandoff":"NO_PREFERENCE","instagramHandle":"  @Reader.One ","sharesInstagram":true}"""))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.instagramHandle").value("reader.one"));

                assertEquals("reader.one", usersRepository.findById(u.getId()).orElseThrow().getInstagramHandle());
        }

        @Test
        void oldWhatsAppFieldIs400() throws Exception {
                User u = newUser();
                currentUser.set(u.getId());

                mvc.perform(put("/api/users/me/privacy").contentType("application/json")
                                .content(
                                                """
                                                                {"openLibrary":true,"preferredHandoff":"NO_PREFERENCE","instagramHandle":null,"sharesInstagram":false,"whatsAppNumber":"+972501234567"}"""))
                                .andExpect(status().isBadRequest());
        }

        // ----------validation ----------
        @ParameterizedTest
        @MethodSource("badPrivacyBodies")
        void badPrivacy_is400_writesNothing_noEcho(String body, String leakedFragment) throws Exception {
                User u = newUser();
                currentUser.set(u.getId());

                String response = mvc.perform(put("/api/users/me/privacy")
                                .contentType("application/json").content(body))
                                .andExpect(status().isBadRequest())
                                .andReturn().getResponse().getContentAsString();

                assertFalse(response.contains(leakedFragment), "response echoed input");
                User reloaded = usersRepository.findById(u.getId()).orElseThrow();
                assertNull(reloaded.getInstagramHandle());
                assertFalse(reloaded.isOpenLibrary());
        }

        static Stream<Arguments> badPrivacyBodies() {
                return Stream.of(
                                Arguments.of(
                                                """
                                                                {"openLibrary":true,"preferredHandoff":"NO_PREFERENCE","instagramHandle":"evil.com/x","sharesInstagram":false}""",
                                                "evil.com/x"),
                                Arguments.of(
                                                """
                                                                {"openLibrary":true,"preferredHandoff":"NO_PREFERENCE","instagramHandle":"a..b","sharesInstagram":false}""",
                                                "a..b"),
                                Arguments.of("""
                                                {"openLibrary":true,"preferredHandoff":"NO_PREFERENCE","sharesInstagram":true}""",
                                                "sharesInstagram\":true"),
                                Arguments.of("""
                                                {"preferredHandoff":"NO_PREFERENCE","sharesInstagram":false}""",
                                                "NO_PREFERENCE"),
                                Arguments.of("""
                                                {"openLibrary":true,"preferredHandoff":"TELEPATHY","sharesInstagram":false}""",
                                                "TELEPATHY"));
        }

        @Test
        void profile_blank_tooLong_areRejected() throws Exception {
                User u = newUser();
                currentUser.set(u.getId());
                for (String body : List.of(
                                "{\"firstName\":\"   \",\"lastName\":\"L\"}",
                                "{\"firstName\":\"" + "a".repeat(51) + "\",\"lastName\":\"L\"}",
                                "{\"firstName\":\"F\",\"lastName\":\"" + "l".repeat(51) + "\"}")) {
                        mvc.perform(put("/api/users/me/profile/firstlastname").contentType("application/json")
                                        .content(body))
                                        .andExpect(status().isBadRequest());
                }
                assertNull(usersRepository.findById(u.getId()).orElseThrow().getFirstName());
                assertNull(usersRepository.findById(u.getId()).orElseThrow().getLastName());
        }

        // ---------- 3. added fields ----------
        @ParameterizedTest
        @ValueSource(strings = { "id", "username", "featuredAddressId", "bio" })
        void extraField_is400(String field) throws Exception {
                User u = newUser();
                currentUser.set(u.getId());
                mvc.perform(put("/api/users/me/profile/firstlastname").contentType("application/json")
                                .content("{\"firstName\":\"F\",\"lastName\":\"L\",\"" + field + "\":\"x\"}"))
                                .andExpect(status().isBadRequest());
        }

        // ---------- 4. @DynamicUpdate----------
        @Test
        void dynamicUpdate_keepsColumnsTheWriteNeverTouched() {
                User u = newUser();
                Location location = locationRepository.save(
                                new Location(u, findCityByNameEn("Haifa"), "Main Street", "1", null));

                tx.executeWithoutResult(s -> {
                        User stale = usersRepository.findById(u.getId()).orElseThrow();
                        jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", location.getId(),
                                        u.getId());
                        stale.updateProfileFirstnmaeLastname("New", "Name");
                        usersRepository.flush();
                });

                assertEquals(location.getId(), jdbc.queryForObject(
                                "SELECT featured_address_id FROM users WHERE id = ?", String.class, u.getId()));
        }

        // ---------- 5. Race: setFeaturedShop vs updateProfile ----------
        @RepeatedTest(20)
        void race_featuredShop_vs_profileUpdate() throws Exception {
                User u = newUser();
                Location location = locationRepository.save(
                                new Location(u, findCityByNameEn("Haifa"), "Main Street", "1", null));
                CyclicBarrier barrier = new CyclicBarrier(2);
                ExecutorService pool = Executors.newFixedThreadPool(2);

                Callable<Void> setPointer = () -> {
                        try {
                                currentUser.set(u.getId());
                                barrier.await();
                                tx.executeWithoutResult(status -> userService.setFeaturedAddressId(location.getId()));
                                return null;
                        } finally {
                                currentUser.clear();
                        }
                };
                Callable<Void> editNames = () -> {
                        try {
                                currentUser.set(u.getId());
                                barrier.await();
                                tx.executeWithoutResult(
                                                status -> userService.updateProfileFirstnmaeandlLastname(
                                                                new ProfileFirstnameLastnameUpdateRequest("F", "L")));
                                return null;
                        } finally {
                                currentUser.clear();
                        }
                };

                try {
                        for (Future<Void> f : pool.invokeAll(List.of(setPointer, editNames)))
                                f.get(10, TimeUnit.SECONDS);
                } finally {
                        pool.shutdownNow();
                }

                User after = usersRepository.findById(u.getId()).orElseThrow();
                assertEquals(location.getId(), after.getFeaturedAddressId());
                assertEquals("F", after.getFirstName());
                assertEquals("L", after.getLastName());
        }

        @Test
        void badHandle_isNotWrittenToTheLog(CapturedOutput output) throws Exception {
                User u = newUser();
                currentUser.set(u.getId());

                mvc.perform(put("/api/users/me/privacy").contentType("application/json")
                                .content(
                                                """
                                                                {"openLibrary":true,"preferredHandoff":"NO_PREFERENCE","instagramHandle":"bad/handle-98765","sharesInstagram":false}"""))
                                .andExpect(status().isBadRequest());

                assertThat(output.getAll()).doesNotContain("bad/handle-98765");
        }

        @Test
        void ownerViewHasTheFeaturedAddressIdButPublicViewNeverDoes() throws Exception {
                User u = userWithPrivacy(false);
                Location loc = locationRepository.save(
                                new Location(u, findCityByNameEn("Haifa"), null, null, null));

                currentUser.set(u.getId());
                mvc.perform(get("/api/users/me"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.featuredAddressId").value(org.hamcrest.Matchers.nullValue()));

                jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", loc.getId(), u.getId());

                mvc.perform(get("/api/users/me"))
                                .andExpect(jsonPath("$.featuredAddressId").value(loc.getId()));
                mvc.perform(get("/api/users/{n}", u.getUsername()))
                                .andExpect(jsonPath("$.featuredAddressId").doesNotExist());
        }
}