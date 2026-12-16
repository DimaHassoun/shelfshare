package com.shelfshare.backend.mail;

public record EmailMessage(String to, String subject, String body) {

    public EmailMessage {
        // "to" comes from our database, so a line break means a bug: fail loudly.
        if (to == null || to.contains("\r") || to.contains("\n")) {
            throw new IllegalArgumentException("Invalid recipient");
        }
        // The subject may contain user text (a book title): flatten control characters.
        subject = subject.replaceAll("\\p{Cntrl}+", " ").strip();
        if (subject.length() > 150) subject = subject.substring(0, 150);
    }

    /* A record prints every component: never print the recipient or the body. */
    @Override
    public String toString() {
        return "EmailMessage[subject=" + subject + "]";
    }
}