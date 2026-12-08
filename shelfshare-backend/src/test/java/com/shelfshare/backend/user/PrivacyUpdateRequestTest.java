package com.shelfshare.backend.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

class PrivacyUpdateRequestTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private Set<String> violationPaths(String handle, boolean shares) {
        PrivacyUpdateRequest request = new PrivacyUpdateRequest(true, shares, HandoffMethod.NO_PREFERENCE, handle);
        return validator.validate(request).stream()
                .map(v -> v.getPropertyPath().toString())
                .collect(Collectors.toSet());
    }

    @Test
    void normalizesBeforeValidation() {
        PrivacyUpdateRequest request = new PrivacyUpdateRequest(true, true, HandoffMethod.NO_PREFERENCE,
                "  @Reader.One ");

        assertEquals("reader.one", request.instagramHandle());
        assertEquals(Set.of(), violationPaths("  @Reader.One ", true));
    }

    @Test
    void blankHandleBecomesNull() {
        assertNull(new PrivacyUpdateRequest(true, false, HandoffMethod.NO_PREFERENCE, "   ").instagramHandle());
        assertNull(new PrivacyUpdateRequest(true, false, HandoffMethod.NO_PREFERENCE, "@").instagramHandle());
    }

    @ParameterizedTest
    @ValueSource(strings = { "a", "reader.one", "reader_one", "a_b.c9", "123" })
    void acceptsValidHandles(String handle) {
        assertEquals(Set.of(), violationPaths(handle, false));
    }

    @Test
    void acceptsExactlyThirtyCharacters() {
        assertEquals(Set.of(), violationPaths("x".repeat(30), false));
    }

    @ParameterizedTest
    @ValueSource(strings = { "a..b", ".abc", "abc.", "has space", "evil.com/x", "name?x=1", "a#b", "a-b",
            "\u00fcn\u00ef", "a@b" })
    void rejectsInvalidHandles(String handle) {
        assertEquals(Set.of("instagramHandle"), violationPaths(handle, false));
    }

    @Test
    void rejectsThirtyOneCharacters() {
        assertEquals(Set.of("instagramHandle"), violationPaths("x".repeat(31), false));
    }

    @Test
    void sharingWithoutAHandleIsRejected() {
        assertEquals(Set.of("sharingConsistent"), violationPaths(null, true));
    }
}