package com.shelfshare.backend.location;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.common.ConflictException;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.ResourceNotFoundException;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

import com.shelfshare.backend.common.ErrorCodes;

@Service
public class LocationService {
    public static final int MAX_LOCATION = 2;
    static final String MSG_LOCATION_LIMIT = "A user can have at most " + MAX_LOCATION + " locations.";

    private final LocationRepository locationRepository;
    private final UserService userService;
    private final CurrentUser currentUser;
    private final CityService cityService;

    public LocationService(LocationRepository locationRepository, UserService userService, CurrentUser currentUser,
            CityService cityService) {
        this.locationRepository = locationRepository;
        this.userService = userService;
        this.currentUser = currentUser;
        this.cityService = cityService;
    }

    @Transactional(readOnly = true)
    public List<LocationResponse> findOwnLocations() {
        return locationRepository.findOwnLocationsOrdered(currentUser.id())
                .stream()
                .map(LocationResponse::from)
                .toList();
    }

    /*
     * Caller must pass a user's featuredAddressId, never an id taken from the
     * client.
     */
    @Transactional(readOnly = true)
    public Optional<PublicLocationResponse> findPublicLocationById(String id) {
        return locationRepository.findPublicLocationById(id);
    }

    /*
     * Lock order for every operation (one global order): the user row first,
     * then the location row. The user lock is the first statement, so the
     * count below reads data committed by any earlier create.
     */
    @Transactional
    public LocationResponse create(LocationRequest request) {
        User owner = userService.getByIdForUpdate();
        if (locationRepository.countByOwner_Id(owner.getId()) >= MAX_LOCATION) {
            throw new ConflictException(MSG_LOCATION_LIMIT, ErrorCodes.LOCATION_LIMIT);
        }
        City city = cityService.getByCode(request.cityCode());
        Location created = new Location(owner, city, request.street(),
                request.houseNum(), request.apartmentNum());
        return LocationResponse.from(locationRepository.save(created));
    }

    /*
     * User row first, then the location row. Clearing the pointer locks only the
     * user row.
     */
    @Transactional
    public void delete(String id) {
        User owner = userService.getByIdForUpdate();
        Location location = locationRepository.findByIdAndOwner_IdForUpdate(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Location", id));
        if (location.getId().equals(owner.getFeaturedAddressId())) {
            userService.setFeaturedAddressId( null);
        }
        locationRepository.delete(location);
    }

    /* Same order as delete: user row first, then the location row. */
    @Transactional
    public void setPublicLocation(String id) {
        userService.getByIdForUpdate();
        Location location = locationRepository.findByIdAndOwner_IdForUpdate(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Location", id));
        userService.setFeaturedAddressId( location.getId());
    }

    @Transactional
    public void clearPublicLocation() {
        userService.getByIdForUpdate();
        userService.setFeaturedAddressId(null);
    }
}