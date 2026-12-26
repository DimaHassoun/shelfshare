import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import styles from "./DiscoverPage.module.css";
import UserLibCard from "../../components/UserLibCard/UserLibCard.tsx";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { loadDiscover, selectDiscover } from "../../Store/sliceDiscover.ts";
import { loadDiscoverBooks, selectDiscoverBooks } from "../../Store/sliceDiscoverBooks.ts";
import { loadCities, selectCities } from "../../Store/sliceCities.ts";
import {
  DISCOVER_BOOKS_PAGE_SIZE, DISCOVER_PAGE_SIZE, MAX_BOOKS_OFFSET, type BookSortDto, type UserSortDto,
} from "../../api/dto.ts";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";
import { genreOptions } from "../../types/genres.ts";
import { parseBookListQuery } from "../../utils/bookListQuery.ts";
import { buildCityOptions, findCityOption } from "../../utils/cityOptions.ts";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import useResponsiveShelfPages from "../../hooks/useResponsiveShelfPages.ts";
import type { Shelf } from "../../types/shelf.ts";
import type { UserIdBrand } from "../../types/brand.ts";
import useCityFilter from "../../hooks/useCityFilter.ts";
import useIsPhone, { MAX_PHONE_ROWS } from "../../hooks/useIsPhone.ts";

const USER_SORTS: { value: UserSortDto; label: string }[] = [
  { value: "USERNAME", label: "Username A-Z" },
  { value: "NAME", label: "Name A-Z" },
  { value: "FREE_BOOKS", label: "Most free books" },
];
const MAX_USER_PAGE_INDEX = Math.floor(MAX_BOOKS_OFFSET / DISCOVER_PAGE_SIZE);
const MAX_BOOK_PAGE_INDEX = Math.floor(MAX_BOOKS_OFFSET / DISCOVER_BOOKS_PAGE_SIZE);

type BookSortKey = "added" | "title" | "author";
const BOOK_SORTS: { key: BookSortKey; label: string; sort: BookSortDto; direction: "ASC" | "DESC" }[] = [
  { key: "added", label: "Newest first", sort: "ADDED", direction: "DESC" },
  { key: "title", label: "Title A-Z", sort: "TITLE", direction: "ASC" },
  { key: "author", label: "Author A-Z", sort: "AUTHOR", direction: "ASC" },
];

/** Display-only shelf for the Discover rows: the id makes BookCard hide the owner actions. */
const DISCOVER_SHELF: Shelf = { id: ALL_BOOKS_SHELF_ID, name: "Discover", ownerId: "" as UserIdBrand };

export default function ComponentDiscover() {
  const dispatch = useAppDispatch();
  const [params, setParams] = useSearchParams();

  // ---- books (top: search and filters) ----
  const books = useAppSelector(selectDiscoverBooks);
  const { items: cities, status: citiesStatus } = useAppSelector(selectCities);
  const cityOptions = useMemo(() => buildCityOptions(cities), [cities]);

  // Every value from the URL is whitelisted or clamped (SEC-22).
  const parsed = parseBookListQuery(params);
  const { sort, direction, status, genre, q } = parsed;
  const bookPage = Math.min(parsed.page, MAX_BOOK_PAGE_INDEX);
  const rawCity = Number.parseInt(params.get("city") ?? "", 10);
  const cityCode = Number.isInteger(rawCity) && rawCity > 0 ? rawCity : undefined;
  const sortKey: BookSortKey = sort === "TITLE" ? "title" : sort === "AUTHOR" ? "author" : "added";

  useEffect(() => {
    if (citiesStatus === "idle") void dispatch(loadCities());
  }, [citiesStatus, dispatch]);

  // Splits the current page into rows that fit the width.
  const { gridRef, firstCardRef, visibleBookRows, booksPerRow } = useResponsiveShelfPages(books.items);
  const isPhone = useIsPhone();
  const booksPageSize = isPhone ? booksPerRow * MAX_PHONE_ROWS : DISCOVER_BOOKS_PAGE_SIZE;

  useEffect(() => {
    const request = dispatch(loadDiscoverBooks({
      page: bookPage, size: booksPageSize, sort, direction, status, genre, q, cityCode,
    }));
    return () => { request.abort(); };
  }, [dispatch, bookPage, booksPageSize, sort, direction, status, genre, q, cityCode]);

  // A bigger page size (rotation) can leave the URL past the last page.
  useEffect(() => {
    if (books.status !== "succeeded" || books.items.length || bookPage === 0 || books.totalPages === 0) return;
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set("page", String(books.totalPages - 1));
      return next;
    }, { replace: true });
  }, [books.status, books.items.length, books.totalPages, bookPage, setParams]);

  /** Changes a filter and goes back to the first page. */
  function updateBookParams(change: (next: URLSearchParams) => void, keepPage = false) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      change(next);
      if (!keepPage) next.set("page", "0");
      return next;
    }, keepPage ? undefined : { replace: false });
  }

  // Search text: debounced into the URL; the render-time sync keeps back/forward working.
  const [searchText, setSearchText] = useState(q ?? "");
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    setSyncedQ(q);
    if (q || searchText.trim().length >= 2) setSearchText(q ?? "");
  }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const text = searchText.trim();
      const validQ = text.length >= 2 ? text.slice(0, 50) : undefined;
      if ((validQ ?? "") === (q ?? "")) return;
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.delete("q");
        if (validQ) next.set("q", validQ);
        next.set("page", "0");
        return next;
      }, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText, q, setParams]);

  // City text: must resolve to a listed city before it becomes a filter.
  const [cityText, setCityText] = useState("");
  const [syncedCity, setSyncedCity] = useState("");
  const cityKey = `${cityCode ?? ""}|${cityOptions.length}`;
  if (cityKey !== syncedCity) {
    setSyncedCity(cityKey);
    if (cityCode === undefined) setCityText("");
    else {
      const option = cityOptions.find((o) => o.code === cityCode);
      if (option) setCityText(option.label);
    }
  }
  function onCityTextChange(text: string) {
    setCityText(text);
    if (!text.trim()) {
      updateBookParams((next) => next.delete("city"));
      return;
    }
    const match = findCityOption(cityOptions, text);
    if (match && match.code !== cityCode) updateBookParams((next) => next.set("city", String(match.code)));
  }

  const hasFilters = Boolean(q || status || genre || cityCode !== undefined);
  function clearFilters() {
    setSearchText("");
    setCityText("");
    updateBookParams((next) => {
      next.delete("q");
      next.delete("status");
      next.delete("genre");
      next.delete("city");
    });
  }

  const bookPages = Math.max(1, books.totalPages);
  const booksLoading = books.status === "idle" || books.status === "loading";

  const users = useAppSelector(selectDiscover);
  const userSort = USER_SORTS.find((s) => s.value === params.get("usort"))?.value ?? "USERNAME";
  const parsedUserPage = Number.parseInt(params.get("upage") ?? "0", 10);
  const userPage = Number.isFinite(parsedUserPage) ? Math.min(Math.max(0, parsedUserPage), MAX_USER_PAGE_INDEX) : 0;
  const rawUserCity = Number.parseInt(params.get("ucity") ?? "", 10);
  const userCityCode = Number.isInteger(rawUserCity) && rawUserCity > 0 ? rawUserCity : undefined;
  const rawUserQ = params.get("uq")?.trim() ?? "";
  const userQ = rawUserQ.length >= 2 ? rawUserQ.slice(0, 50) : undefined;

  useEffect(() => {
    const request = dispatch(loadDiscover({
      page: userPage, size: DISCOVER_PAGE_SIZE, sort: userSort, cityCode: userCityCode, q: userQ,
    }));
    return () => { request.abort(); };
  }, [dispatch, userPage, userSort, userCityCode, userQ]);

  /** city: a code sets the filter, null clears it, undefined keeps it. A city change goes back to page 0. */
  function updateUsers(next: { page?: number; sort?: UserSortDto; city?: number | null }) {
    setParams((current) => {
      const nextParams = new URLSearchParams(current);
      nextParams.set("usort", next.sort ?? userSort);
      nextParams.set("upage", String(next.page ?? userPage));
      if (next.city === null) nextParams.delete("ucity");
      else if (next.city !== undefined) nextParams.set("ucity", String(next.city));
      return nextParams;
    });
  }

  const userCity = useCityFilter(userCityCode, cityOptions, (code) =>
    updateUsers({ city: code ?? null, page: 0 }));

  // Username search: debounced into the URL; the render-time sync keeps back/forward working.
  const [userSearchText, setUserSearchText] = useState(userQ ?? "");
  const [syncedUserQ, setSyncedUserQ] = useState(userQ);
  if (userQ !== syncedUserQ) {
    setSyncedUserQ(userQ);
    if (userQ || userSearchText.trim().length >= 2) setUserSearchText(userQ ?? "");
  }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const text = userSearchText.trim();
      const validQ = text.length >= 2 ? text.slice(0, 50) : undefined;
      if ((validQ ?? "") === (userQ ?? "")) return;
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.delete("uq");
        if (validQ) next.set("uq", validQ);
        next.set("upage", "0");
        return next;
      }, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [userSearchText, userQ, setParams]);

  const hasUserFilters = userCityCode !== undefined || userQ !== undefined;
  const userPages = Math.max(1, users.totalPages);
  const usersLoading = users.status === "idle" || users.status === "loading";

  const usersStatusText = usersLoading && !users.items.length ? "Loading libraries…"
    : users.status === "failed" ? "Libraries could not be loaded."
      : `${users.total} ${users.total === 1 ? "library" : "libraries"} found`;

  return (
    <div className={styles.discoverPage}>
      <section className={styles.discoverIntro}>
        <div>
          <h1 className={styles.heading}>Someone's shelf<br />is waiting for you.</h1>
          <p className={styles.introText}>
            Browse the books people have actually held, read, and are ready to pass forward.
          </p>
        </div>
        <div className={styles.introBookStack}>
          <div className={`${styles.tinyBook} ${styles.b1}`} />
          <div className={`${styles.tinyBook} ${styles.b2}`} />
          <div className={`${styles.tinyBook} ${styles.b3}`} />
          <div className={`${styles.tinyBook} ${styles.b4}`} />
        </div>
      </section>

      <section className={styles.searchSurface}>
        <div className={styles.searchTop}>
          <div>
            <span className={styles.eyebrow}><Search size={13} /> Search books</span>
            <h2>Find a story near you</h2>
          </div>
          {hasFilters && (
            <button type="button" className={styles.filterToggle} onClick={clearFilters}>Clear filters</button>
          )}
        </div>

        <div className={styles.filterFlex}>
          <label className={styles.filterControl}>
            <span>Title or author</span>
            <input
              dir="auto"
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search books"
              aria-label="Search by title or author"
            />
          </label>

          <label className={styles.filterControl}>
            <span>City</span>
            <input
              list="discover-city-options"
              value={cityText}
              onChange={(event) => onCityTextChange(event.target.value)}
              placeholder="Any city"
              autoComplete="off"
            />
            <datalist id="discover-city-options">
              {cityOptions.map((option) => <option key={option.code} value={option.label} />)}
            </datalist>
          </label>

          <label className={styles.filterControl}>
            <span>Available as</span>
            <select
              value={parsed.statusUi}
              onChange={(event) => updateBookParams((next) => {
                if (event.target.value === "all") next.delete("status");
                else next.set("status", event.target.value);
              })}
            >
              <option value="all">Any</option>
              <option value="free">Free / giveaway</option>
              <option value="sale">For sale</option>
              <option value="display">Display only</option>
            </select>
          </label>

          <label className={styles.filterControl}>
            <span>Genre</span>
            <select
              value={parsed.genreUi}
              onChange={(event) => updateBookParams((next) => {
                if (event.target.value === "all") next.delete("genre");
                else next.set("genre", event.target.value);
              })}
            >
              <option value="all">All genres</option>
              {genreOptions.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>

          <label className={styles.filterControl}>
            <span>Sort by</span>
            <select
              value={sortKey}
              onChange={(event) => {
                const chosen = BOOK_SORTS.find((s) => s.key === event.target.value) ?? BOOK_SORTS[0];
                updateBookParams((next) => {
                  next.set("sort", chosen.sort);
                  next.set("direction", chosen.direction);
                });
              }}
            >
              {BOOK_SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className={styles.booksSection}>
        <div role="status">
          <p className={styles.eyebrow}>{hasFilters ? "Matching books" : "Just placed on a shelf"}</p>
          <h2>{hasFilters ? `${books.total} ${books.total === 1 ? "book" : "books"} found` : "Fresh from real libraries"}</h2>
        </div>
        <div className={styles.shelfRows}>
          {visibleBookRows.map((rowBooks, rowIndex) => (
            <ShelfRow
              key={`discover-row-${rowIndex}`}
              books={rowBooks}
              bookshelf={DISCOVER_SHELF}
              FullVisible={true}
              gridRef={rowIndex === 0 ? gridRef : undefined}
              firstCardRef={rowIndex === 0 ? firstCardRef : undefined}
            />
          ))}
          {booksLoading && !books.items.length && <div className={styles.noResults}><p>Loading books…</p></div>}
          {books.status === "failed" && <div className={styles.noResults}><p>{books.error?.message ?? "Books could not be loaded."}</p></div>}
          {books.status === "succeeded" && !books.items.length && (
            <div className={styles.noResults}><p>{hasFilters ? "No books match these filters." : "No books have been shared yet."}</p></div>
          )}
        </div>
        {bookPages > 1 && (
          <nav className={styles.pager} aria-label="Books pages">
            <button type="button" disabled={bookPage === 0} aria-label="Previous page"
              onClick={() => updateBookParams((next) => next.set("page", String(bookPage - 1)), true)}>
              <ArrowLeft size={16} />
            </button>
            <span>Page {bookPage + 1} of {bookPages}</span>
            <button type="button" disabled={bookPage >= bookPages - 1} aria-label="Next page"
              onClick={() => updateBookParams((next) => next.set("page", String(bookPage + 1)), true)}>
              <ArrowRight size={16} />
            </button>
          </nav>
        )}
      </section>

      <section className={styles.libraryCardsSection}>
        <header className={styles.userSectionHeader}>
          <div>
            <p className={styles.eyebrow}>Good neighbors, good shelves</p>
            <h2>Libraries to wander through</h2>
          </div>
          <div className={styles.userFilters}>
            <label className={styles.sortControl}>
              <span>Username</span>
              <input
                type="search"
                value={userSearchText}
                onChange={(event) => setUserSearchText(event.target.value)}
                placeholder="Search username"
                aria-label="Search libraries by username"
                maxLength={50}
                autoComplete="off"
              />
            </label>
            <label className={styles.sortControl}>
              <span>City</span>
              <input
                list="discover-user-city-options"
                value={userCity.text}
                onChange={(event) => userCity.onTextChange(event.target.value)}
                placeholder="Any city"
                autoComplete="off"
              />
              <datalist id="discover-user-city-options">
                {cityOptions.map((option) => <option key={option.code} value={option.label} />)}
              </datalist>
            </label>
            <label className={styles.sortControl}>
              <span>Sort libraries</span>
              <select value={userSort} onChange={(event) => updateUsers({ sort: event.target.value as UserSortDto, page: 0 })}>
                {USER_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>
        </header>
        <p className="sr-only" role="status">{usersStatusText}</p>
        <div className={styles.libraryCardGrid}>
          {users.items.map((card) => <UserLibCard key={card.username} card={card} />)}
          {usersLoading && !users.items.length && <div className={styles.noResults}><p>Loading libraries…</p></div>}
          {users.status === "failed" && <div className={styles.noResults}><p>{users.error?.message ?? "Libraries could not be loaded."}</p></div>}
          {users.status === "succeeded" && !users.items.length && (
            <div className={styles.noResults}>
              <p>{hasUserFilters ? "No open libraries match these filters." : "No open libraries yet."}</p>
            </div>
          )}
        </div>
        {userPages > 1 && (
          <nav className={styles.pager} aria-label="Libraries pages">
            <button type="button" onClick={() => updateUsers({ page: userPage - 1 })} disabled={userPage === 0} aria-label="Previous page">
              <ArrowLeft size={16} />
            </button>
            <span>Page {userPage + 1} of {userPages}</span>
            <button type="button" onClick={() => updateUsers({ page: userPage + 1 })} disabled={userPage >= userPages - 1} aria-label="Next page">
              <ArrowRight size={16} />
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}