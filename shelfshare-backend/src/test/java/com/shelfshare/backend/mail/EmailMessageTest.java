package com.shelfshare.backend.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class EmailMessageTest {

    @Test
    void subjectWithHeaderInjectionCharactersIsFlattened() {
        EmailMessage message = new EmailMessage("alice@example.com", "Hello\r\nBcc: x", "body");

        assertThat(message.subject()).isEqualTo("Hello Bcc: x");
        assertThat(message.subject()).doesNotContain("\r").doesNotContain("\n");
    }

    @Test
    void recipientWithLineBreakIsRejected() {
        assertThatThrownBy(() -> new EmailMessage("alice@example.com\nBcc: x", "Subject", "body"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Invalid recipient");
    }

    @Test
    void toStringDoesNotContainBody() {
        EmailMessage message = new EmailMessage("alice@example.com", "Subject", "private message body");

        assertThat(message.toString()).doesNotContain("private message body");
    }
}
