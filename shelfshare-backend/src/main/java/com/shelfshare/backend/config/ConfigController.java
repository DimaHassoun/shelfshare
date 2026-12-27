package com.shelfshare.backend.config;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/config")
public class ConfigController {

    private final AppProperties props;

    public ConfigController(AppProperties props) {
        this.props = props;
    }

    @GetMapping
    public ConfigResponse getConfig() {
        return new ConfigResponse(
                props.demo().enabled(),
                props.deletion().gracePeriod().toHours());
    }
}