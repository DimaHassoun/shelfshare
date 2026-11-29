package com.shelfshare.backend.user;

import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

    @Column(unique = true, nullable = false, length = 50)
    private String username;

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

    void setFeaturedAddressId(String featuredAddressId) {
        this.featuredAddressId = featuredAddressId;
    }
}
