package com.shelfshare.backend.discover;

import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;
import com.shelfshare.backend.user.PublicUserResponse;

@RestController
@RequestMapping("/api/users")
public class DiscoverController {

    private final DiscoverService discoverService;

    public DiscoverController(DiscoverService discoverService) {
        this.discoverService = discoverService;
    }

    /* Unknown sort or direction gives 400 (type mismatch handler). */
    @GetMapping
    public PageResponse<UserCardResponse> discover(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = PageRules.DEFAULT_SIZE) int size,
            @RequestParam(defaultValue = "USERNAME") UserSort sort,
            @RequestParam(required = false) Sort.Direction direction,
            @RequestParam(required = false) Integer cityCode,
            @RequestParam(required = false) String q) {
        return discoverService.getCards(page, size, sort, direction, cityCode, q);
    }

    /* "/api/users/me" (UserController) is a literal, so it wins over {username}. */
    @GetMapping("/{username}")
    public PublicUserResponse byUsername(@PathVariable String username) {
        return discoverService.getPublicProfile(username);
    }
}