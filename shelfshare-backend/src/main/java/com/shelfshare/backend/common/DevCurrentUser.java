package com.shelfshare.backend.common;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
@Component
@Profile("dev")
class DevCurrentUser implements CurrentUser {
    @Override
    public String id() { return "1"; }  
}
