package com.shelfshare.backend.shelf;

import java.net.URI;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/shelves")
public class ShelfController {

    private final ShelfService shelfService;

    public ShelfController(ShelfService shelfService) {
        this.shelfService = shelfService;
    }

    @GetMapping("/{id}")
    public ShelfResponse getShelf(@PathVariable UUID id) {
        return shelfService.getVisibleById(id.toString());
    }

    @PostMapping
    public ResponseEntity<ShelfResponse> createShelf(@Valid @RequestBody ShelfRequest request) {
        ShelfResponse response = shelfService.create(request);
        URI location = URI.create("/api/shelves/" + response.id());
        return ResponseEntity.created(location).body(response);
    }

    @PutMapping("/{id}")
    public ShelfResponse updateShelf(@PathVariable UUID id, @Valid @RequestBody ShelfRequest request) {
        return shelfService.update(id.toString(), request);
    }

}