package com.shelfshare.backend.discover;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;
import com.shelfshare.backend.location.LocationService;
import com.shelfshare.backend.location.CityNameResponse;
import com.shelfshare.backend.user.PublicUserResponse;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Service
public class DiscoverService {

    private final DiscoverRepository discoverRepository;
    private final UserService userService;
    private final LocationService locationService;

    public DiscoverService(DiscoverRepository discoverRepository, UserService userService,
            LocationService locationService) {
        this.discoverRepository = discoverRepository;
        this.userService = userService;
        this.locationService = locationService;
    }

    /* Public read. Limits are checked in PageRules; the sort comes from the UserSort whitelist. */
    @Transactional(readOnly = true)
    public PageResponse<UserCardResponse> getCards(int page, int size, UserSort sort, Sort.Direction direction) {
        Pageable pageable = PageRules.of(page, size, sort.toSort(direction));
        Page<UserCardResponse> cards = discoverRepository.pageCards(BookStatus.GIVEAWAY, pageable);
        return PageResponse.of(cards.getContent(), cards);
    }

    /*
     * Public single profile. City tier only, and only when featuredAddressId is set.
     */
    @Transactional(readOnly = true)
    public PublicUserResponse getPublicProfile(String username) {
        User user = userService.getByUsername(username);
        CityNameResponse city = user.getFeaturedAddressId() == null
                ? null
                : locationService.findCityById(user.getFeaturedAddressId()).orElse(null);
        return PublicUserResponse.from(
                user,
                city == null ? null : city.nameEn(),
                city == null ? null : city.nameHe());
    }
}