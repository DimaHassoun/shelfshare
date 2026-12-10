package com.shelfshare.backend.user;

import java.time.Instant;

public record AccountDeletionRequested(String userId, Instant deletionDate) { }
