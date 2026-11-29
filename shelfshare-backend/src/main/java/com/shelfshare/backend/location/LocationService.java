package com.shelfshare.backend.location;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Service
public class LocationService {
    public static final int MAX_LOCATION = 2;
    static final String MSG_LOCATION_LIMIT = "A user can have at most " + MAX_LOCATION + " locations.";

    private final LocationRepository locationRepository;
    private final UserService userService;
    private final CurrentUser currentUser;

    public LocationService(LocationRepository locationRepository, UserService userService, CurrentUser currentUser) {
        this.locationRepository = locationRepository;
        this.userService = userService;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<LocationResponse> findOwnLocations() {
        return locationRepository.findByOwner_IdOrderByCityAscStreetAscIdAsc(currentUser.id())
                .stream()
                .map(LocationResponse::from)
                .toList();
    }

    /*
     * Lock order for every operation (one global order): the user row first,
     * then the location row. The user lock is the first statement, so the
     * count below reads data committed by any earlier create.
     */
    @Transactional
    public LocationResponse create(LocationRequest request) {
        User owner = userService.getByIdForUpdate(currentUser.id());
        if (locationRepository.countByOwner_Id(owner.getId()) >= MAX_LOCATION) {
            throw new ConflictException(MSG_LOCATION_LIMIT);
        }
        Location created = new Location(owner, request.city(), request.street(),
                request.houseNum(), request.apartmentNum());
        return LocationResponse.from(locationRepository.save(created));
    }

    /* User row first, then the location row. Clearing the pointer locks only the user row. */
    @Transactional
    public void delete(String id) {
        User owner = userService.getByIdForUpdate(currentUser.id());
        Location location = locationRepository.findByIdAndOwner_IdForUpdate(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Location", id));
        if (location.getId().equals(owner.getFeaturedAddressId())) {
            userService.setFeaturedAddressId(owner.getId(), null);
        }
        locationRepository.delete(location);
    }

    /* Same order as delete: user row first, then the location row. */
    @Transactional
    public void setPublicLocation(String id) {
        userService.getByIdForUpdate(currentUser.id());
        Location location = locationRepository.findByIdAndOwner_IdForUpdate(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Location", id));
        userService.setFeaturedAddressId(currentUser.id(), location.getId());
    }

    @Transactional
    public void clearPublicLocation() {
        userService.getByIdForUpdate(currentUser.id());
        userService.setFeaturedAddressId(currentUser.id(), null);
    }
}