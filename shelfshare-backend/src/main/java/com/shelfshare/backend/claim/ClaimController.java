package com.shelfshare.backend.claim;

import java.util.UUID;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.common.PageResponse;

@RestController
@RequestMapping("/api")
@ConditionalOnProperty(name = "app.claims.enabled", havingValue = "true")
public class ClaimController {
    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @PostMapping("/books/{bookId}/requests")
    @ResponseStatus(HttpStatus.CREATED)
    public void create(@PathVariable UUID bookId) {
        claimService.create(bookId.toString());
    }

    @GetMapping("/requests/incoming")
    public PageResponse<IncomingClaimResponse> incoming(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return claimService.getIncoming(page, size);
    }

    @PostMapping("/requests/{id}/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void accept(@PathVariable UUID id) {
        claimService.accept(id.toString());
    }
}
