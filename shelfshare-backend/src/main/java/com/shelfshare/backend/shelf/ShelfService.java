package com.shelfshare.backend.shelf;

import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ErrorCodes;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Service
public class ShelfService {

    static final String MSG_SHELF_NAME_TAKEN = "You already have a shelf with this name";
    /*
     * The server writes this suffix from the violated key; the submitted name sits
     * before it.
     */
    private static final String NAME_UNIQUE_KEY_SUFFIX = "for key 'shelves.uk_shelves_owner_name'";
    private static final int MYSQL_DUPLICATE_ENTRY = 1062;

    private final ShelfRepository shelfRepository;
    private final UserService userService;
    private final CurrentUser currentUser;
     private final Clock clock;

    public ShelfService(ShelfRepository shelfRepository, UserService userService, CurrentUser currentUser,  Clock clock) {
        this.shelfRepository = shelfRepository;
        this.userService = userService;
        this.currentUser = currentUser;
        this.clock=clock;
    }

    /*
     * Public read. The caller sees a shelf of their own, or a shelf of an owner
     * whose
     * library is open. Anything else looks exactly like a missing shelf (404).
     */
    @Transactional(readOnly = true)
    public ShelfResponse getVisibleById(String id) {
        return toResponse(shelfRepository.findVisibleById(id, currentUser.id(), Instant.now(clock))
                .orElseThrow(() -> new ResourceNotFoundException("Shelf", id)));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Shelf getOwnedByIdForUpdate(String id) {
        return getOwnedByIdForUpdateFor(currentUser.id(), id);
    }

    /*
     * ownerId is a server-side id (session or a just-created account), never
     * request input.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public Shelf getOwnedByIdForUpdateFor(String ownerId, String id) {
        return shelfRepository.findByIdAndOwner_IdForUpdate(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Shelf", id));
    }

    @Transactional(readOnly = true, propagation = Propagation.MANDATORY)
    public Shelf getOwnedById(String id) {
        String currentUserId = currentUser.id();

        return shelfRepository.findByIdAndOwner_Id(id, currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Shelf", id));
    }

    @Transactional
    public ShelfResponse create(ShelfRequest request) {
        return createShelfFor(currentUser.id(), request);
    }

    /* ownerId is a server-side id, never request input (SEC-01). */
    @Transactional
    public ShelfResponse createShelfFor(String ownerId, ShelfRequest request) {
        User owner = userService.getById(ownerId);
        // Friendly answer for the normal case; the unique index decides in a race.
        if (shelfRepository.countByOwnerAndName(owner.getId(), request.name()) > 0) {
            throw nameTaken();
        }
        try {
            // Flush now, so a duplicate fails inside this method and can be translated here.
            return toResponse(shelfRepository.saveAndFlush(new Shelf(request.name(), owner)));
        } catch (DataIntegrityViolationException e) {
            throw translate(e);
        }
    }

    @Transactional
    public ShelfResponse update(String id, ShelfRequest request) {
        Shelf shelf = getOwnedById(id);
        if (shelfRepository.countByOwnerAndNameExcluding(shelf.getOwnerId(), request.name(), shelf.getId()) > 0) {
            throw nameTaken();
        }
        shelf.setName(request.name());
        try {
            shelfRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw translate(e);
        }
        return toResponse(shelf);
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

    private static ConflictException nameTaken() {
        return new ConflictException(MSG_SHELF_NAME_TAKEN, ErrorCodes.SHELF_NAME_TAKEN);
    }

    /*
     * Turns the name-index violation into the stable 409; anything else is rethrown
     * unchanged.
     * The driver message contains the submitted name, so only its fixed ending is
     * compared.
     * Nothing from the message is returned (Hibernate logs it separately, see
     * application.properties).
     */
    private static RuntimeException translate(DataIntegrityViolationException e) {
        if (e.getMostSpecificCause() instanceof SQLException sql
                && sql.getErrorCode() == MYSQL_DUPLICATE_ENTRY
                && sql.getMessage() != null
                && sql.getMessage().endsWith(NAME_UNIQUE_KEY_SUFFIX)) {
            return nameTaken();
        }
        return e;
    }

    private ShelfResponse toResponse(Shelf shelf) {
        return new ShelfResponse(
                shelf.getId(),
                shelf.getName(),
                shelf.getOwnerId(),
                shelf.getOwnerUsername());
    }
}