package com.shelfshare.backend.support;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import com.shelfshare.backend.mail.EmailMessage;
import com.shelfshare.backend.mail.EmailSender;

public class RecordingEmailSender implements EmailSender {
    private final List<EmailMessage> sent = new CopyOnWriteArrayList<>();

    @Override
    public void send(EmailMessage message) {
        sent.add(message);
    }

    public List<EmailMessage> sent() {
        return sent;
    }

    public void clear() {
        sent.clear();
    }
}
