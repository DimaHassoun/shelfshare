package com.shelfshare.backend.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Serves index.html for client-side routes so a browser refresh works.
 * Uses @Controller (not @RestController) because it returns a view name.
 * Keep it outside the package covered by the REST controller rule.
 * Every new route in main.tsx must be added here.
 */
@Controller
class SpaForward {

    @GetMapping({
            "/login", "/signup",
            "/forgot-password", "/reset-password",
            "/library", "/discover",
            "/shelves/{shelfId}",
            "/users/{username}", "/users/{username}/profile",
            "/settings", "/settings/profile", "/settings/privacy", 
            "/guide-page", "/accessibility"
    })
    String forward() {
        return "forward:/index.html";
    }
}
