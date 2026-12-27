package com.shelfshare.backend.config;

import java.time.Duration;

import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;

/**
 * Centralizes application-level configuration using type-safe properties.
 *
 * Defaults keep the application in its normal production-safe mode
 * when no environment-specific configuration is provided.
 */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @DefaultValue @Valid Demo demo,
        @DefaultValue @Valid Deletion deletion) {

        public record Demo(
            @DefaultValue("false") boolean enabled,
            // How long an account created in demo mode lives.
            @DefaultValue("24h") @DurationMin(hours = 1) Duration accountLifetime,
            // Cap on unexpired accounts that have an expiry.
            @DefaultValue("100") @Min(1) int maxLiveAccounts) {
    }

    public record Deletion(
            // Minimum one hour, whole hours only: the API reports the period in hours.
            @DefaultValue("15d") @DurationMin(hours = 1) Duration gracePeriod) {

        @AssertTrue(message = "app.deletion.grace-period must be a whole number of hours")
        public boolean isWholeHours() {
            return gracePeriod == null || gracePeriod.equals(Duration.ofHours(gracePeriod.toHours()));
        }
    }

}