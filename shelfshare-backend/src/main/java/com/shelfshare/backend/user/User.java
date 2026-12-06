package com.shelfshare.backend.user;

import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/*
 * @DynamicUpdate: Hibernate writes only the changed columns. Without it every
 * UPDATE lists all columns, so a transaction holding a stale copy of this row
 * would overwrite columns that another transaction changed and committed.
 */
@Entity
@DynamicUpdate
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "first_name", length = 50)
    private String firstName;

    @Column(name = "last_name", length = 50)
    private String lastName;

    @Column(unique = true, nullable = false, length = 50)
    private String username;

    /* Stored normalized (NFKC, lower-case). Null only for accounts created before signup existed. */
    @Column(name = "email", length = 254)
    private String email;

    /* Already encoded by the password encoder. No getter yet: login (11b) will add one. */
    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Column(length = 500)
    private String bio;

    @Column(name = "is_open_library", nullable = false)
    private boolean openLibrary = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_handoff", nullable = false, length = 30)
    private HandoffMethod preferredHandoff = HandoffMethod.NO_PREFERENCE;

    /* Stored lower-case without "@". Never a URL: the client builds the link. */
    @Column(name = "instagram_handle", length = 30)
    private String instagramHandle;

    @Column(name = "shares_instagram", nullable = false)
    private boolean sharesInstagram = false;

    @Column(name = "featured_address_id", length = 36)
    private String featuredAddressId;

    protected User() {
    }

    public User(String username) {
        this.username = username;
    }

    public String getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getFeaturedAddressId() {
        return featuredAddressId;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public String getBio() {
        return bio;
    }

    public boolean isOpenLibrary() {
        return openLibrary;
    }

    public HandoffMethod getPreferredHandoff() {
        return preferredHandoff;
    }

    public String getInstagramHandle() {
        return instagramHandle;
    }

    public boolean isSharesInstagram() {
        return sharesInstagram;
    }

    void setFeaturedAddressId(String featuredAddressId) {
        this.featuredAddressId = featuredAddressId;
    }

    /* Signup only. The hash is already encoded, never a plain password. */
    void setCredentials(String email, String passwordHash) {
        this.email = email;
        this.passwordHash = passwordHash;
    }

    void updateProfile(String firstName, String lastName, String bio) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.bio = bio;
    }

    void updatePrivacy(boolean openLibrary, HandoffMethod preferredHandoff, String instagramHandle,
            boolean sharesInstagram) {
        if (sharesInstagram && instagramHandle == null) {
            throw new IllegalArgumentException("Invalid privacy settings");
        }
        this.openLibrary = openLibrary;
        this.preferredHandoff = preferredHandoff == null ? HandoffMethod.NO_PREFERENCE : preferredHandoff;
        this.instagramHandle = instagramHandle;
        this.sharesInstagram = sharesInstagram;
    }
}