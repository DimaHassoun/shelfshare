package com.shelfshare.backend.shelf;

import java.net.URI;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/shelves")
public class ShelfController {

    private final ShelfService shelfService;

    public ShelfController(ShelfService shelfService) {
        this.shelfService = shelfService;
    }

    @GetMapping
    public PageResponse<ShelfResponse> getShelves(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = PageRules.DEFAULT_SIZE) int size) {
        Page<Shelf> shelves = shelfService.findOwn(page, size);
        return PageResponse.of(shelves.getContent().stream().map(this::toResponse).toList(), shelves);
    }

    @GetMapping("/{id}")
    public ShelfResponse getShelf(@PathVariable UUID id) {
        return toResponse(shelfService.getById(id.toString()));
    }

    @PostMapping
    public ResponseEntity<ShelfResponse> createShelf(@Valid @RequestBody ShelfRequest request) {
        Shelf created = shelfService.create(request);
        ShelfResponse response = toResponse(created);
        URI location = URI.create("/api/shelves/" + created.getId());
        return ResponseEntity.created(location).body(response);
    }

    @PutMapping("/{id}")
    public ShelfResponse updateShelf(@PathVariable UUID id, @Valid @RequestBody ShelfRequest request) {
        return toResponse(shelfService.update(id.toString(), request));
    }

    private ShelfResponse toResponse(Shelf shelf) {
        return new ShelfResponse(
                shelf.getId(),
                shelf.getName(),
                shelf.getOwnerId());
    }
}