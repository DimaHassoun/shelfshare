package com.shelfshare.backend.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

class PublicUserResponseTest {

    @Test
    void closedLibraryOmitsContactAndCityFields() {
        User user = new User("reader");
        user.updatePrivacy(false, HandoffMethod.MEET_NEARBY, "reader.one", true);

        PublicUserResponse response = PublicUserResponse.from(user, "Haifa", "\u05d7\u05d9\u05e4\u05d4");

        assertEquals(false, response.openLibrary());
        assertNull(response.preferredHandoff());
        assertNull(response.cityNameEn());
        assertNull(response.cityNameHe());
        assertNull(response.instagramHandle());
    }

    @Test
    void openLibraryHonorsIndividualSharingSettings() {
        User user = new User("reader");
        user.updatePrivacy(true, HandoffMethod.MEET_NEARBY, "reader.one", true);

        PublicUserResponse response = PublicUserResponse.from(user, "Haifa", "\u05d7\u05d9\u05e4\u05d4");

        assertEquals(true, response.openLibrary());
        assertEquals(HandoffMethod.MEET_NEARBY, response.preferredHandoff());
        assertEquals("Haifa", response.cityNameEn());
        assertEquals("\u05d7\u05d9\u05e4\u05d4", response.cityNameHe());
        assertEquals("reader.one", response.instagramHandle());
    }

    @Test
    void openLibraryWithSharingOffOmitsTheHandle() {
        User user = new User("reader");
        user.updatePrivacy(true, HandoffMethod.MEET_NEARBY, "reader.one", false);

        assertNull(PublicUserResponse.from(user, null, null).instagramHandle());
    }
}