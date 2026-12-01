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

    @Column(length = 500)
    private String bio;

    @Column(name = "is_open_library", nullable = false)
    private boolean openLibrary = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_handoff", nullable = false, length = 30)
    private HandoffMethod preferredHandoff = HandoffMethod.NO_PREFERENCE;

    @Column(name = "whatsapp_number", length = 16)
    private String whatsAppNumber;

    @Column(name = "shares_whatsapp", nullable = false)
    private boolean sharesWhatsApp = false;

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

    public String getWhatsAppNumber() {
        return whatsAppNumber;
    }

    public boolean isSharesWhatsApp() {
        return sharesWhatsApp;
    }

    void setFeaturedAddressId(String featuredAddressId) {
        this.featuredAddressId = featuredAddressId;
    }

    void updateProfile(String firstName, String lastName, String bio) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.bio = bio;
    }

    void updatePrivacy(boolean openLibrary, HandoffMethod preferredHandoff, String whatsAppNumber, boolean sharesWhatsApp) {
        if (sharesWhatsApp && whatsAppNumber == null) {
            throw new IllegalArgumentException("Invalid privacy settings");
        }
        this.openLibrary = openLibrary;
        this.preferredHandoff = preferredHandoff == null ? HandoffMethod.NO_PREFERENCE : preferredHandoff;
        this.whatsAppNumber = whatsAppNumber;
        this.sharesWhatsApp = sharesWhatsApp;
    }
}
