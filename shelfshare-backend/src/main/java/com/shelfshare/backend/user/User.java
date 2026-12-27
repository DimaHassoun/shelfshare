package com.shelfshare.backend.user;

import java.time.Instant;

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

    /*
     * Stored normalized (NFKC, lower-case). Null only for accounts created before
     * signup existed.
     */
    @Column(name = "email", length = 254)
    private String email;

    /*
     * Already encoded by the password encoder. No getter yet: login (11b) will add
     * one.
     */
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

    @Enumerated(EnumType.STRING)
    @Column(name = "account_status", nullable = false)
    private AccountStatus accountStatus = AccountStatus.ACTIVE;

    @Column(name = "deletion_requested_at")
    private Instant deletionRequestedAt;

    /* Set once at creation in demo mode. NULL means the account never expires. */
    @Column(name = "demo_expires_at", updatable = false)
    private Instant demoExpiresAt;

    /*
     * Bumped on every password change. A session whose principal carries an older
     * value is ended.
     */
    @Column(name = "credentials_version", nullable = false)
    private int credentialsVersion;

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

    /*
     * Package-private on purpose: only UserService (login lookup) may read
     * credentials.
     */
    String getEmail() {
        return email;
    }

    String getPasswordHash() {
        return passwordHash;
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

    AccountStatus getAccountStatus() {
        return accountStatus;
    }

    public Instant getDeletionRequestedAt() {
        return deletionRequestedAt;
    }

    /*
     * True when the account is pending and was requested at or before the cutoff
     * (grace period over).
     */
    boolean isDeletionDue(Instant cutoff) {
        return accountStatus == AccountStatus.PENDING_DELETION
                && deletionRequestedAt != null
                && !deletionRequestedAt.isAfter(cutoff);
    }

    boolean isExpired(Instant now) {
        return demoExpiresAt != null && !demoExpiresAt.isAfter(now);
    }

    void setFeaturedAddressId(String featuredAddressId) {
        this.featuredAddressId = featuredAddressId;
    }

    /* Signup only. The hash is already encoded, never a plain password. */
    void setCredentials(String email, String passwordHash) {
        this.email = email;
        this.passwordHash = passwordHash;
    }

    Instant getDemoExpiresAt() {
        return demoExpiresAt;
    }

    /*
     * Creation only: the column is not updatable, so a later call is never saved.
     */
    void setDemoExpiresAt(Instant demoExpiresAt) {
        this.demoExpiresAt = demoExpiresAt;
    }

    void updateProfileFirstnmaeLastname(String firstName, String lastName) {
        this.firstName = firstName;
        this.lastName = lastName;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    void requestDeletion(Instant now) {
        this.accountStatus = AccountStatus.PENDING_DELETION;
        this.deletionRequestedAt = now;
    }

    void cancelDeletion() {
        this.accountStatus = AccountStatus.ACTIVE;
        this.deletionRequestedAt = null;
    }

    int getCredentialsVersion() {
        return credentialsVersion;
    }

    /* The hash is already encoded. Bumping the version ends every older session. */
    void replacePasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
        this.credentialsVersion++;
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