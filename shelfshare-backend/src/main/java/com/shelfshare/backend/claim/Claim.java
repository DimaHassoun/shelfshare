package com.shelfshare.backend.claim;

import java.time.Instant;

import com.shelfshare.backend.book.Book;
import com.shelfshare.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "book_requests")
public class Claim {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requester_id", nullable = false)
    private User requester;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Claim() {
    }

    public Claim(Book book, User requester) {
        this.book = book;
        this.requester = requester;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public String getBookId() {
        return book.getId();
    }

    public String getRequesterId() {
        return requester.getId();
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
