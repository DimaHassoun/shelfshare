package com.shelfshare.backend.shelf;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;
import org.springframework.transaction.annotation.Propagation;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import com.shelfshare.backend.common.PageRules;

@Service
public class ShelfService {

    private final ShelfRepository shelfRepository;
    private final UserService userService;
    private final CurrentUser currentUser;
    /*
     * Server-chosen sort for the shelf list. Field names must match Shelf (checked
     * by the paging test).
     */
    private static final Sort OWN_SHELVES_SORT = Sort.by("name", "id");

    public ShelfService(ShelfRepository shelfRepository, UserService userService, CurrentUser currentUser) {
        this.shelfRepository = shelfRepository;
        this.userService = userService;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public Shelf getById(String id) {
        return shelfRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Shelf", id));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Shelf getOwnedByIdForUpdate(String id) {
        return shelfRepository.findByIdAndOwner_IdForUpdate(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Shelf", id));
    }

    @Transactional(readOnly = true, propagation = Propagation.MANDATORY)
    public Shelf getOwnedById(String id) {
        String currentUserId = currentUser.id();

        return shelfRepository.findByIdAndOwner_Id(id, currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Shelf", id));
    }

    @Transactional
    public Shelf create(ShelfRequest request) {
        User owner = userService.getById(currentUser.id());
        Shelf shelf = new Shelf(request.name(), owner);
        return shelfRepository.save(shelf);
    }

    @Transactional
    public Shelf update(String id, ShelfRequest request) {
        Shelf shelf = getOwnedById(id);
        shelf.setName(request.name());
        return shelf;
    }

    /*
     * The caller (BookShelfService) has already locked the shelf and checked that
     * it
     * is empty. MANDATORY means this can never run outside that transaction.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void delete(Shelf shelf) {
        shelfRepository.delete(shelf);
    }

    /*
     * The caller's own shelves, sorted by name then id (server-chosen sort, never
     * from the client).
     */
    @Transactional(readOnly = true)
    public Page<Shelf> findOwn(int page, int size) {
        return shelfRepository.findByOwner_Id(currentUser.id(),
                PageRules.of(page, size, OWN_SHELVES_SORT));
    }
}
