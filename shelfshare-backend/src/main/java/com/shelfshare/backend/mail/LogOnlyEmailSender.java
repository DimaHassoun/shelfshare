package com.shelfshare.backend.mail;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.mail.enabled", havingValue = "false", matchIfMissing = true)
class LogOnlyEmailSender implements EmailSender {
    private static final Logger log = LoggerFactory.getLogger(LogOnlyEmailSender.class);

    @Override
    public void send(EmailMessage message) {
        log.info("Email not sent (mail disabled): {}", message);
        log.debug("Email body:\n{}", message.body());
    }
}
