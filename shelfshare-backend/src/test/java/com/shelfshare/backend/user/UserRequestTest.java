package com.shelfshare.backend.user;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

class UserRequestTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void acceptsNonBlankUsernameWithinMaximumLength() {
        assertEquals(Set.of(), violationsFor("reader"));
        assertEquals(Set.of(), violationsFor("u".repeat(50)));
    }

    @Test
    void rejectsBlankUsername() {
        assertEquals(Set.of("username"), violationsFor("   "));
    }

    @Test
    void rejectsUsernameLongerThanMaximumLength() {
        assertEquals(Set.of("username"), violationsFor("u".repeat(51)));
    }

    private Set<String> violationsFor(String username) {
        return validator.validate(new UserRequest(username)).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());
    }
}
