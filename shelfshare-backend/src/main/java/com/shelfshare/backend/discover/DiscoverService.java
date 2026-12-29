package com.shelfshare.backend.discover;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shelfshare.backend.book.BookResponse;
import com.shelfshare.backend.book.BookService;
import com.shelfshare.backend.book.BookSort;
import com.shelfshare.backend.book.Genre;
import com.shelfshare.backend.common.SearchPattern;
import com.shelfshare.backend.book.BookStatus;
import com.shelfshare.backend.common.CurrentUser;
import com.shelfshare.backend.common.PageResponse;
import com.shelfshare.backend.common.PageRules;
import com.shelfshare.backend.location.LocationService;
import com.shelfshare.backend.location.PublicLocationResponse;
import com.shelfshare.backend.user.PublicUserResponse;
import com.shelfshare.backend.user.User;
import com.shelfshare.backend.user.UserService;

@Service
public class DiscoverService {

    private final DiscoverRepository discoverRepository;
    private final UserService userService;
    private final LocationService locationService;
    private final BookService bookService;
    private final CurrentUser currentUser;
     private final Clock clock;

    public DiscoverService(DiscoverRepository discoverRepository, UserService userService,
            LocationService locationService, BookService bookService, CurrentUser currentUser,Clock clock) {
        this.discoverRepository = discoverRepository;
        this.userService = userService;
        this.locationService = locationService;
        this.bookService = bookService;
        this.currentUser = currentUser;
        this.clock=clock;
    }

    /*
     * Public read. Limits are checked in PageRules; the sort comes from the
     * UserSort whitelist.
     */
    @Transactional(readOnly = true)
    public PageResponse<UserCardResponse> getCards(int page, int size, UserSort sort, Sort.Direction direction,
            Integer cityCode, String search) {
        Pageable pageable = PageRules.of(page, size, sort.toSort(direction));
        String pattern = SearchPattern.of(search); // 400 for 1 or more than 50 characters, null for blank
        Page<UserCardResponse> cards = discoverRepository.pageCards(
                BookStatus.GIVEAWAY, currentUser.id(), cityCode, pattern, Instant.now(clock),pageable);
        return PageResponse.of(cards.getContent(), cards);
    }

    /*
     * Public single profile. City tier only, and only when featuredAddressId is
     * set.
     */
    @Transactional(readOnly = true)
    public PublicUserResponse getPublicProfile(String username) {
        User user = userService.getByUsername(username);
        PublicLocationResponse city = user.getFeaturedAddressId() == null
                ? null
                : locationService.findPublicLocationById(user.getFeaturedAddressId()).orElse(null);
        if (city == null) {
            return PublicUserResponse.from(user, null, null);
        }
        return PublicUserResponse.from(user, city.nameEn(), city.nameHe(),
                city.street(), city.houseNum(), city.apartmentNum());
    }

    /*
     * Books of other users in open, ACTIVE libraries. Statements: page of ids,
     * count (skipped by Spring Data when the first page is not full), books with
     * genres = at most 3, whatever the data size. Parameters are checked first, so
     * bad input never reaches the database.
     */
    @Transactional(readOnly = true)
    public PageResponse<BookResponse> getBooks(int page, int size, BookSort sort, Sort.Direction direction,
            BookStatus status, Genre genre, Integer cityCode, String search) {
        Pageable pageable = PageRules.of(page, size, sort.toSort(direction));
        String pattern = SearchPattern.of(search);

        Page<String> ids = discoverRepository.pageBookIds(
                currentUser.id(), status, genre, cityCode, pattern,Instant.now(clock), pageable);
        List<BookResponse> items = bookService.getResponsesInOrder(ids.getContent());
        return PageResponse.of(items, ids);
    }
}