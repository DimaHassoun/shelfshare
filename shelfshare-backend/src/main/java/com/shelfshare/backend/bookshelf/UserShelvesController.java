package com.shelfshare.backend.bookshelf;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;

@RestController
@RequestMapping("/api/users")
public class UserShelvesController {
    private final BookShelfService bookShelfService;

    public UserShelvesController(BookShelfService bookShelfService) {
        this.bookShelfService = bookShelfService;
    }

    @GetMapping("/{username}/shelves")
    public PageResponse<ShelfSummaryResponse> shelvesOf(@PathVariable String username,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = PageRules.DEFAULT_SIZE) int size) {
        return bookShelfService.getShelvesOfUser(username, page, size);
    }
}
