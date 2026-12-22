package com.shelfshare.backend.auth;

import java.io.Serial;
import java.util.Collection;
import java.util.List;

import org.springframework.security.core.CredentialsContainer;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.shelfshare.backend.user.LoginAccount;

/*
 * The logged-in identity kept in the session. It holds the user id, the email and the credentials
 * version seen at login, never the entity.
 * The hash is erased by Spring Security right after the password check (CredentialsContainer).
 */
public final class AccountPrincipal implements UserDetails, CredentialsContainer {

    @Serial
    private static final long serialVersionUID = 1L;

    private final String id;
    private final String email;
    private final int credentialsVersion;
    private String passwordHash;

    AccountPrincipal(LoginAccount account) {
        this.id = account.id();
        this.email = account.email();
        this.credentialsVersion = account.credentialsVersion();
        this.passwordHash = account.passwordHash();
    }

    /* Exposes the stable user id without leaking the rest of the user entity. */
    public String getId() {
        return id;
    }

    /* The version this session was created with; ActiveAccountFilter compares it with the user row. */
    public int getCredentialsVersion() {
        return credentialsVersion;
    }

    /* ShelfShare has no role-based authorization yet, so this principal grants no authorities. */
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of();
    }

    /* Returns the login hash until Spring erases credentials after authentication. */
    @Override
    public String getPassword() {
        return passwordHash;
    }

    /* Spring Security uses this accessor for the normalized email username. */
    @Override
    public String getUsername() {
        return email;
    }

    /* Removes the password hash from memory after successful authentication. */
    @Override
    public void eraseCredentials() {
        this.passwordHash = null;
    }

    /* Keeps diagnostic output free of email and password data. */
    @Override
    public String toString() {
        return "AccountPrincipal[id=" + id + "]";
    }
}