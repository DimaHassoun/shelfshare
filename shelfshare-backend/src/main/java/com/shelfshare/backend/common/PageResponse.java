package com.shelfshare.backend.common;

import java.util.List;

import org.springframework.data.domain.Page;

public record PageResponse<T>(
        List<T> items,
        int page,
        int size,
        long total,
        int totalPages) {

    public static <T> PageResponse<T> of(List<T> items, Page<?> source) {
        return new PageResponse<>(items, source.getNumber(), source.getSize(),
                source.getTotalElements(), source.getTotalPages());
    }
}