package com.shelfshare.backend.auth;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.shelfshare.backend.user.UserService;

/* Loads a login account by its normalized email. The "username" Spring talks about is our email. */
@Service
class AccountUserDetailsService implements UserDetailsService {

    private final UserService userService;

    AccountUserDetailsService(UserService userService) {
        this.userService = userService;
    }

    /* Spring calls this email lookup during authentication. Missing login accounts fail as 401. */
    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return userService.findLoginAccountByEmail(email)
                .map(AccountPrincipal::new)
                .orElseThrow(() -> new UsernameNotFoundException("Account not found"));
    }
}