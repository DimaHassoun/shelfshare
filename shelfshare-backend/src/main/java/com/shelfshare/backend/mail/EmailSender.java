package com.shelfshare.backend.mail;

public interface EmailSender {
    void send(EmailMessage message);
}
