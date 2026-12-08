package com.shelfshare.backend.auth;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.user.MyUserResponse;

import jakarta.validation.Valid;

/*
 * The resource is the deletion REQUEST, not the account: POST creates it, DELETE removes it
 * (the account goes back to ACTIVE). Both answer with the owner view, so the client can update its banner.
 */
@RestController
@RequestMapping("/api/users/me/deletion-request")
public class AccountDeletionController {

    private final AccountDeletionService accountDeletionService;

    public AccountDeletionController(AccountDeletionService accountDeletionService) {
        this.accountDeletionService = accountDeletionService;
    }

    @PostMapping
    public MyUserResponse request(@Valid @RequestBody DeleteAccountRequest request) {
        return accountDeletionService.requestDeletion(request.password());
    }

    @DeleteMapping
    public MyUserResponse cancel() {
        return accountDeletionService.cancelDeletion();
    }
}