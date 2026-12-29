package com.shelfshare.backend.config;

public record ConfigResponse(
        boolean demoMode,
        long deletionGraceHours
) {}