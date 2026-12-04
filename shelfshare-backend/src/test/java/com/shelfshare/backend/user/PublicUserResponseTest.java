package com.shelfshare.backend.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

class PublicUserResponseTest {

    @Test
    void closedLibraryOmitsContactAndLocationFields() {
        User user = new User("reader");
        user.updatePrivacy(false, HandoffMethod.MEET_NEARBY, "+972501234567", true);

        PublicUserResponse response = PublicUserResponse.from(user, "Haifa");

        assertEquals(false, response.openLibrary());
        assertNull(response.preferredHandoff());
        assertNull(response.city());
        assertNull(response.whatsAppNumber());
    }

    @Test
    void openLibraryHonorsIndividualSharingSettings() {
        User user = new User("reader");
        user.updatePrivacy(true, HandoffMethod.MEET_NEARBY, "+972501234567", true);

        PublicUserResponse response = PublicUserResponse.from(user, "Haifa");

        assertEquals(true, response.openLibrary());
        assertEquals(HandoffMethod.MEET_NEARBY, response.preferredHandoff());
        assertEquals("Haifa", response.city());
        assertEquals("+972501234567", response.whatsAppNumber());
    }
}
