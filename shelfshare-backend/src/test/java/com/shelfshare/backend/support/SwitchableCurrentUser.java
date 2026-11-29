package com.shelfshare.backend.support;

import com.shelfshare.backend.common.CurrentUser;

/*
 * Test-only CurrentUser. The caller is chosen per thread, so a test can act as
 * user A, then as user B. Fails closed: no user set means an exception.
 */
public class SwitchableCurrentUser implements CurrentUser {

    /* يعزل حالة المستخدم للThread */
    private final ThreadLocal<String> current = new ThreadLocal<>();

    public void set(String userId) {
        current.set(userId);
    }

    public void clear() {
        current.remove();
    }

    @Override
    public String id() {
        String id = current.get();
        if (id == null) {
            throw new IllegalStateException("Test did not choose a current user");
        }
        return id;
    }
}