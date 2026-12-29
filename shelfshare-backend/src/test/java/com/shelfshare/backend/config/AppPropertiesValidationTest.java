package com.shelfshare.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.context.properties.bind.validation.BindValidationException;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

/* Binding and validation only: no database, no web layer. */
class AppPropertiesValidationTest {

    @EnableConfigurationProperties(AppProperties.class)
    static class PropertiesOnly {
    }

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withUserConfiguration(PropertiesOnly.class);

    @Test
    void defaultsAreTheNormalMode() {
        runner.run(context -> {
            AppProperties props = context.getBean(AppProperties.class);
            assertThat(props.demo().enabled()).isFalse();
            assertThat(props.deletion().gracePeriod()).isEqualTo(Duration.ofDays(15));
        });
    }

    @Test
    void aWholeNumberOfHoursIsAccepted() {
        runner.withPropertyValues("app.deletion.grace-period=2h").run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context.getBean(AppProperties.class).deletion().gracePeriod())
                    .isEqualTo(Duration.ofHours(2));
        });
    }

    @ParameterizedTest
    @ValueSource(strings = { "0h", "30m", "90m", "-1h" })
    void aShortOrPartialHourGracePeriodStopsStartup(String value) {
        runner.withPropertyValues("app.deletion.grace-period=" + value).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().isInstanceOf(BindValidationException.class);
        });
    }
}
