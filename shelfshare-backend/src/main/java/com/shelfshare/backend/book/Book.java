package com.shelfshare.backend.book;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

import com.shelfshare.backend.user.User;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "books")
public class Book {
    static final String MSG_INVALID_GENRES = "Invalid genre list";
    public static final int MAX_GENRES = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, length = 100)
    private String author;

    @Column(nullable = false, length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "book_condition", nullable = false, length = 20)
    private BookCondition condition;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BookStatus status;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    @ElementCollection(fetch = FetchType.LAZY) // LAZY is default for element collections
    @CollectionTable(name = "book_genres", joinColumns = @JoinColumn(name = "book_id"))
    @Column(name = "genre", nullable = false, length = 30)
    @Enumerated(EnumType.STRING)
    private Set<Genre> genres = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    protected Book() {
    }

    public Book(User owner, String title, String author, String description, Set<Genre> genres,
            BookCondition condition, BookStatus status,
            BigDecimal price) {
        this.owner = owner;
        this.title = title;
        this.author = author;
        this.description = description;
        this.condition = condition;
        this.status = status;
        this.price = price;
        this.genres = copyOfValidGenres(genres);
    }

    public String getId() {
        return id;
    }

    public String getOwnerId() {
        return owner.getId();
    }

    public String getOwnerUsername() {
        return owner.getUsername();
    }

    public String getTitle() {
        return title;
    }

    public String getAuthor() {
        return author;
    }

    public String getDescription() {
        return description;
    }

    public BookCondition getCondition() {
        return condition;
    }

    public BookStatus getStatus() {
        return status;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void markAsDisplay() {
        status = BookStatus.DISPLAY;
        price = null;
    }

    Set<Genre> getGenres() {
        return Collections.unmodifiableSet(genres);
    }

    void updateDetails(String title, String author, String description, Set<Genre> genres,
            BookCondition condition,
            BookStatus status,
            BigDecimal price) {
        this.title = title;
        this.author = author;
        this.description = description;
        this.condition = condition;
        this.status = status;
        this.price = price;
        Set<Genre> updatedGenres = copyOfValidGenres(genres);
        this.genres.clear();
        this.genres.addAll(updatedGenres);
    }

    /*
     * Second line of defense behind BookRequest. Protects callers that never
     * go through HTTP validation. Never put user input in the message.
     */
    private static Set<Genre> copyOfValidGenres(Set<Genre> genres) {
        if (genres == null) {
            throw new IllegalArgumentException(MSG_INVALID_GENRES);
        }
        boolean hasNull = genres.stream().anyMatch(Objects::isNull);
        if (hasNull || genres.size() > MAX_GENRES) {
            throw new IllegalArgumentException(MSG_INVALID_GENRES);
        }
        return new HashSet<>(genres);
    }
}
