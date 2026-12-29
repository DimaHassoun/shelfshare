package com.shelfshare.backend.auth;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/demo/accounts")
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
class DemoAccountController {

    private final DemoAccountService service;

    DemoAccountController(DemoAccountService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    DemoCredentials create(HttpServletRequest request) {
        LoggerFactory.getLogger(DemoAccountController.class).info("demo ip: remote={} cf={} xff={}",
        request.getRemoteAddr(), request.getHeader("CF-Connecting-IP"),
        request.getHeader("X-Forwarded-For"));
        return service.create(request.getRemoteAddr());
    }
}