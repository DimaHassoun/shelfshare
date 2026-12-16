package com.shelfshare.backend.common;

import java.util.Locale;

public final class SearchPattern {
    public static final int MIN_LENGTH = 2;
    public static final int MAX_LENGTH = 50;

    private SearchPattern() {
    }

    public static String of(String search) {
        if (search == null) {
            return null;
        }
        String text = search.strip().toLowerCase(Locale.ROOT);
        if (text.isEmpty()) {
            return null;
        }
        if (text.length() < MIN_LENGTH || text.length() > MAX_LENGTH) {
            throw new InvalidRequestException("Search must be 2 to 50 characters");
        }
        String escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
