package com.shelfshare.backend.demo;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;

class SampleLibraryTest {

    @Test
    void everySampleObeysTheRequestRules() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            for (var sample : SampleLibrary.SHELVES) {
                assertThat(validator.validate(sample.shelf())).isEmpty();
                sample.books().forEach(book -> assertThat(validator.validate(book)).isEmpty());
            }
        }
    }
}