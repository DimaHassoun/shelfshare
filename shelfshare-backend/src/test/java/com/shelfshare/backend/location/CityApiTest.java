package com.shelfshare.backend.location;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import com.shelfshare.backend.support.AbstractIntegrationTest;
import com.shelfshare.backend.user.User;

class CityApiTest extends AbstractIntegrationTest {

        @Autowired
        private LocationRepository locationRepository;

        @Test
        void cityListHasReferenceDataAndMatchesTheDatabaseInOrder() throws Exception {
                MvcResult result = mvc.perform(get("/api/cities"))
                                .andExpect(status().isOk())
                                .andReturn();

                List<Map<String, Object>> body = JsonPath.read(
                                result.getResponse().getContentAsString(), "$");
                assertThat(body).isNotEmpty();
                assertThat(body).anySatisfy(city -> assertThat(city.get("nameEn")).isEqualTo("Haifa"));
                Map<String, Object> haifa = body.stream()
                                .filter(city -> "Haifa".equals(city.get("nameEn")))
                                .findFirst()
                                .orElseThrow();
                assertThat(haifa.get("nameHe")).isEqualTo("\u05d7\u05d9\u05e4\u05d4");

                List<Map<String, Object>> expected = jdbc.query(
                                "SELECT code, name_en, name_he FROM cities "
                                                + "ORDER BY name_en COLLATE utf8mb4_0900_ai_ci, name_he, code",
                                (rs, rowNum) -> Map.of(
                                                "code", rs.getInt("code"),
                                                "nameEn", rs.getString("name_en"),
                                                "nameHe", rs.getString("name_he")));

                assertThat(body).hasSize(expected.size());
                for (int i = 0; i < expected.size(); i++) {
                        Map<String, Object> actual = body.get(i);
                        Map<String, Object> wanted = expected.get(i);
                        assertThat(((Number) actual.get("code")).intValue()).isEqualTo(wanted.get("code"));
                        assertThat(actual.get("nameEn")).isEqualTo(wanted.get("nameEn"));
                        assertThat(actual.get("nameHe")).isEqualTo(wanted.get("nameHe"));
                }

                List<Integer> zoharCodes = jdbc.queryForList(
                                "SELECT code FROM cities WHERE name_en = 'Zohar' ORDER BY code", Integer.class);
                List<Integer> responseCodes = body.stream()
                                .filter(city -> "Zohar".equals(city.get("nameEn")))
                                .map(city -> ((Number) city.get("code")).intValue())
                                .distinct()
                                .sorted()
                                .toList();
                assertThat(responseCodes).containsExactlyElementsOf(zoharCodes);
        }

        @Test
        void unknownOrMissingCityCodeGives400AndWritesNothing() throws Exception {
                User owner = createUser("city-validation");
                currentUser.set(owner.getId());
                long before = jdbc.queryForObject(
                                "SELECT COUNT(*) FROM pickup_addresses WHERE owner_id = ?",
                                Long.class, owner.getId());

                mvc.perform(post("/api/locations").contentType(MediaType.APPLICATION_JSON)
                                .content("{\"cityCode\":2147483647,\"street\":\"Herzl\"}"))
                                .andExpect(status().isBadRequest());
                mvc.perform(post("/api/locations").contentType(MediaType.APPLICATION_JSON)
                                .content("{\"street\":\"Herzl\"}"))
                                .andExpect(status().isBadRequest());

                long after = jdbc.queryForObject(
                                "SELECT COUNT(*) FROM pickup_addresses WHERE owner_id = ?",
                                Long.class, owner.getId());
                assertThat(after).isEqualTo(before);
        }

        @Test
        void validCityCodeCreatesLocationWithBothNames() throws Exception {
                User owner = createUser("city-create");
                currentUser.set(owner.getId());
                City haifa = findCityByNameEn("Haifa");

                mvc.perform(post("/api/locations").contentType(MediaType.APPLICATION_JSON)
                                .content("{\"cityCode\":" + haifa.getCode()
                                                + ",\"street\":\"Herzl\",\"houseNum\":\"12\",\"apartmentNum\":\"4\"}"))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.city.code").value(haifa.getCode()))
                                .andExpect(jsonPath("$.city.nameEn").value("Haifa"))
                                .andExpect(jsonPath("$.city.nameHe").value("\u05d7\u05d9\u05e4\u05d4"));
        }

        @Test
        void publicProfileAndDiscoverShowBothCityNames() throws Exception {
                User owner = createUser("city-public");
                owner = userRepository.save(owner);
                jdbc.update("UPDATE users SET is_open_library = TRUE WHERE id = ?", owner.getId());
                Location location = locationRepository.save(
                                new Location(owner, findCityByNameEn("Haifa"), "Secret", "12", null));
                jdbc.update("UPDATE users SET featured_address_id = ? WHERE id = ?", location.getId(), owner.getId());

                User viewer = createUser("city-viewer");
                currentUser.set(viewer.getId());

                mvc.perform(get("/api/users/{username}", owner.getUsername()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.cityNameEn").value("Haifa"))
                                .andExpect(jsonPath("$.cityNameHe").value("\u05d7\u05d9\u05e4\u05d4"));

                mvc.perform(get("/api/users").param("size", "50"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.items[?(@.username=='" + owner.getUsername()
                                                + "')].cityNameEn").value("Haifa"))
                                .andExpect(jsonPath("$.items[?(@.username=='" + owner.getUsername()
                                                + "')].cityNameHe").value("\u05d7\u05d9\u05e4\u05d4"));
        }
}
