
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";

import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
import Modal from "../../components/Modal/Modal.tsx";
import ShelfFilterBar from "./ShelfFilterBar.tsx";

import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { selectAuthUser } from "../../Store/sliceAuth.ts";
import { loadOwnShelves, selectOwnShelves, updateOwnShelf } from "../../Store/sliceOwnShelves.ts";
import {
  loadShelfBooks, selectShelfBooks, selectShelfBooksError, selectShelfBooksStatus,
  selectShelfBooksPage,
} from "../../Store/sliceBooksShelf.ts";
import {
  loadOwnerBooks, selectOwnerBooks, selectOwnerBooksError, selectOwnerBooksStatus,
  selectOwnerBooksPage,
} from "../../Store/sliceOwnerBooks.ts";

import useResponsiveShelfPages from "../../hooks/useResponsiveShelfPages.ts";
import useAddBookModal from "../../hooks/useAddBookModal.ts";
import useClickOutside from "../../hooks/useClickOutside.ts";
import { getUiErrorMessage } from "../../api/http.ts";
import { notifyToast } from "../../utils/toastEvents.ts";

import styles from "./FullShelfPage.module.css";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";
import { BOOKS_PAGE_SIZE, type BookListQuery, type BookSortDto } from "../../api/dto.ts";
import type { BookFilters } from "./bookFilters.ts";
import { parseBookListQuery } from "../../utils/bookListQuery.ts"

import { fetchShelf } from "../../api/shelvesApi.ts";
import type { Shelf } from "../../types/shelf.ts";

/** Displays one shelf, or (route "all-books") every book the current user owns. */
export default function FullShelfPage() {
  const dispatch = useAppDispatch();
  const { shelfId: shelfIdParam } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const shelfId = shelfIdParam as ShelfIdBrand;
  // The "all-books" route uses the same page, but the books come from GET /api/books/mine.
  const isAllBooks = shelfIdParam === ALL_BOOKS_SHELF_ID;
  const authUser = useAppSelector(selectAuthUser);
  const currentUserId = (authUser?.id ?? "") as UserIdBrand;
  // Keep the menu open state independent from the selected editor dialog.
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShelfEditOpen, setIsShelfEditOpen] = useState(false);
  const settingsMenuRef = useClickOutside<HTMLDivElement>(isSettingsOpen, () => setIsSettingsOpen(false));
  const settingsButtonRef = useRef<HTMLButtonElement>(null);

  // Load the requested shelf, the user's shelves, and the books to display.
  const ownShelves = useAppSelector(selectOwnShelves);
  const storedShelf = ownShelves.items.find((s) => s.id === shelfId);
  const currentUserShelves = ownShelves.items;

  // A shelf that is not one of mine is loaded by id (the server returns it only for an open library).
  const [foreign, setForeign] = useState<{ shelfId: string; shelf: Shelf | null } | null>(null);
  useEffect(() => {
    if (isAllBooks || ownShelves.status !== "succeeded" || storedShelf) return;
    const controller = new AbortController();
    fetchShelf(shelfId, controller.signal)
      .then((found) => setForeign({ shelfId, shelf: found }))
      .catch(() => { if (!controller.signal.aborted) setForeign({ shelfId, shelf: null }); });
    return () => controller.abort();
  }, [isAllBooks, ownShelves.status, storedShelf, shelfId]);
  const foreignShelf = foreign?.shelfId === shelfId ? foreign.shelf : null;
  const foreignLoading = !isAllBooks && ownShelves.status === "succeeded" && !storedShelf && foreign?.shelfId !== shelfId;

  // Books of one shelf (ignored on the all-books route).
  const shelfOnlyBooks = useAppSelector((state) => selectShelfBooks(state, shelfId));
  const shelfOnlyStatus = useAppSelector((state) => selectShelfBooksStatus(state, shelfId));
  const shelfOnlyError = useAppSelector((state) => selectShelfBooksError(state, shelfId));
  // Every book the user owns (used only on the all-books route).
  const ownedBooks = useAppSelector(selectOwnerBooks);
  const ownedStatus = useAppSelector(selectOwnerBooksStatus);
  const ownedError = useAppSelector(selectOwnerBooksError);
  const shelfPage = useAppSelector((state) => selectShelfBooksPage(state, shelfId));
  const ownerPage = useAppSelector(selectOwnerBooksPage);

  const shelfBooks = isAllBooks ? ownedBooks : shelfOnlyBooks;
  const booksStatus = isAllBooks ? ownedStatus : shelfOnlyStatus;
  const booksError = isAllBooks ? ownedError : shelfOnlyError;

  const urlQuery = useMemo(() => parseBookListQuery(searchParams), [searchParams]);

  const [isRefineOpen, setIsRefineOpen] = useState(false);

  const [searchText, setSearchText] = useState(urlQuery.q ?? "");
  const [syncedQ, setSyncedQ] = useState(urlQuery.q);
  if (urlQuery.q !== syncedQ) {
    setSyncedQ(urlQuery.q);
    // keep what the user typed when the URL has no q because the text is still under 2 characters.
    if (urlQuery.q || searchText.trim().length >= 2) setSearchText(urlQuery.q ?? "");
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextQ = searchText.trim();
      const validQ = nextQ.length >= 2 ? nextQ.slice(0, 50) : undefined;
      if ((validQ ?? "") === (urlQuery.q ?? "")) return;

      const next = new URLSearchParams(searchParams);
      next.delete("q");
      if (validQ) next.set("q", validQ);
      next.set("page", "0");
      setSearchParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText, urlQuery.q, searchParams, setSearchParams]);

  useEffect(() => {
    const apiQuery: Partial<BookListQuery> = {
      page: urlQuery.page,
      size: BOOKS_PAGE_SIZE,
      sort: urlQuery.sort,
      direction: urlQuery.direction,
      status: urlQuery.status,
      genre: urlQuery.genre,
      q: urlQuery.q,
    };
    const request = isAllBooks
      ? dispatch(loadOwnerBooks(apiQuery))
      : dispatch(loadShelfBooks({ shelfId, query: apiQuery }));
    return () => { request.abort(); };
  }, [dispatch, isAllBooks, shelfId, urlQuery.page, urlQuery.sort, urlQuery.direction, urlQuery.status, urlQuery.genre, urlQuery.q]);

  const knownTotalPages = (isAllBooks ? ownerPage : shelfPage).totalPages;

  useEffect(() => {
    if (booksStatus !== "succeeded") return;
    if (shelfBooks.length === 0 && urlQuery.page > 0 && knownTotalPages > 0) {
      const next = new URLSearchParams(searchParams);
      next.set("page", String(Math.max(0, knownTotalPages - 1)));
      setSearchParams(next, { replace: true });
    }
  }, [booksStatus, knownTotalPages, shelfBooks.length, urlQuery.page, searchParams, setSearchParams]);

  useEffect(() => {
    if (ownShelves.status === "idle") dispatch(loadOwnShelves());
  }, [ownShelves.status, dispatch]);

  // Provide a display shelf for the all-books route, which has no stored shelf record.
  const shelf = isAllBooks
    ? { id: shelfId, name: "All books", ownerId: currentUserId }
    : storedShelf ?? foreignShelf ?? undefined;
  const isOwner = Boolean(shelf) && shelf?.ownerId === currentUserId;

  const sortBy: BookFilters["sortBy"] =
    urlQuery.sort === "TITLE" ? "title"
      : urlQuery.sort === "AUTHOR" ? "author"
        : "dateAdded";
  const filters: BookFilters = {
    searchTerm: searchText,
    sortBy,
    isDescending: urlQuery.direction === "DESC",
    statusFilter: urlQuery.statusUi,
    genreFilter: urlQuery.genreUi,
    isRefineOpen,
  };

  const updateUrlFilters = (nextFilters: BookFilters) => {
    const nextSort: BookSortDto =
      nextFilters.sortBy === "title" ? "TITLE"
        : nextFilters.sortBy === "author" ? "AUTHOR"
          : "ADDED";
    const next = new URLSearchParams(searchParams);
    next.set("sort", nextSort);
    next.set("direction", nextFilters.isDescending ? "DESC" : "ASC");
    if (nextFilters.statusFilter === "all") next.delete("status");
    else next.set("status", nextFilters.statusFilter);
    if (nextFilters.genreFilter === "all") next.delete("genre");
    else next.set("genre", nextFilters.genreFilter);
    next.set("page", "0");
    setSearchParams(next);
  };

  const setFilter: Dispatch<SetStateAction<BookFilters>> = (action) => {
    const next = typeof action === "function" ? action(filters) : action;
    updateUrlFilters(next);
  };

  const clearFilters = () => updateUrlFilters({
    ...filters,
    statusFilter: "all",
    genreFilter: "all",
  });

  // Measure available space to split the current server page into visual rows.
  const { gridRef, firstCardRef, visibleBookRows } =
    useResponsiveShelfPages(shelfBooks);

  // The hook manages modal state and saving; the form component collects book details.
  const { isAddBookOpen, openAddBook, closeAddBook, saveBookToShelf, saveExistingBooksToShelf } =
    useAddBookModal({
      page: urlQuery.page,
      size: urlQuery.size,
      sort: urlQuery.sort,
      direction: urlQuery.direction,
      status: urlQuery.status,
      genre: urlQuery.genre,
      q: urlQuery.q,
    }, isAllBooks);
  const serverPage = isAllBooks ? ownerPage : shelfPage;
  const serverTotalPages = Math.max(1, serverPage.totalPages);
  const shelvesLoading = !isAllBooks && (ownShelves.status === "idle" || ownShelves.status === "loading" || foreignLoading);
  const booksLoading = booksStatus === "idle" || booksStatus === "loading";
  const hasActiveFilters = Boolean(urlQuery.q || urlQuery.status || urlQuery.genre);
  const emptyStateMessage = shelvesLoading
    ? "Loading shelf..."
    : !shelf
      ? "This shelf could not be found."
      : booksLoading && !shelfBooks.length
        ? "Loading books..."
        : booksStatus === "failed"
          ? (booksError?.message ?? "Your books could not be loaded.")
          : hasActiveFilters
            ? "No books match these filters."
            : isAllBooks
              ? "You have no books yet."
              : "This shelf is waiting for a book.";

  const statusMessage = shelf && visibleBookRows.length
    ? `${serverPage.total} ${serverPage.total === 1 ? "book" : "books"} found`
    : emptyStateMessage;
  return (
    <div className={styles.libraryPage}>
      <p className="sr-only" role="status">{statusMessage}</p>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>The Collection</p>
          <div className={styles.titleRow}>
            <h1 dir="auto">{shelf?.name ?? "Shelf not found"}</h1>
            {shelf && isOwner && (
              <button type="button" className={styles.addBookButton} onClick={openAddBook}>
                <Plus size={17} /> Add a book
              </button>
            )}
            {/* Stored shelves can be edited; the synthetic All books view cannot. */}
            {shelf && isOwner && !isAllBooks && (
              <div
                className={styles.shelfSettings}
                ref={settingsMenuRef}
                onKeyDown={(event) => {
                  if (event.key !== "Escape" || !isSettingsOpen) return;
                  settingsButtonRef.current?.focus();
                  setIsSettingsOpen(false);
                }}
                onBlur={(event) => {
                  // Some browsers give no relatedTarget on a mouse click, so close only when focus really moved elsewhere.
                  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsSettingsOpen(false);
                }}
              >
                <button
                  ref={settingsButtonRef}
                  type="button"
                  className={styles.settingsButton}
                  onClick={() => setIsSettingsOpen((open) => !open)}
                  aria-label="Shelf settings"
                  aria-expanded={isSettingsOpen}
                >
                  <MoreHorizontal size={18} />
                </button>
                {isSettingsOpen && (
                  <div className={styles.settingsMenu}>
                    <button
                      type="button"
                      onClick={() => {
                        // Focus the trigger first, so the dialog returns focus to it on close.
                        settingsButtonRef.current?.focus();
                        setIsSettingsOpen(false);
                        setIsShelfEditOpen(true);
                      }}
                    >
                      <Pencil size={15} /> Edit name
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          {foreignShelf && (
            <p className={styles.subtext}>
              Shelf of <Link to={`/users/${encodeURIComponent(foreignShelf.ownerUsername ?? "")}`}>@{foreignShelf.ownerUsername}</Link>
            </p>
          )}
          <p className={styles.subtext}>
            {isAllBooks ? "Every book you own, on any shelf" : "Every volume on this shelf"}
          </p>
        </div>
        <div className={styles.volumeCount}>
          <strong>{serverPage.total}</strong>
          <span>volumes</span>
        </div>
      </header>

      <ShelfFilterBar
        filters={filters}
        setFilter={setFilter}
        clearFilters={clearFilters}
        onSearchChange={setSearchText}
        onRefineToggle={() => setIsRefineOpen((open) => !open)}
      />

      <div className={styles.shelves}>
        {/* Distinguish an empty shelf, no filter matches, and an invalid shelf route. */}
        {shelf && visibleBookRows.length ? (
          visibleBookRows.map((rowBooks, rowIndex) => (
            <ShelfRow
              key={`${shelf.id}-row-${rowIndex}`}
              books={rowBooks}
              bookshelf={shelf}
              FullVisible={true}
              gridRef={rowIndex === 0 ? gridRef : undefined}
              firstCardRef={rowIndex === 0 ? firstCardRef : undefined}
            />
          ))
        ) : (
          <div className={styles.emptyState}>
            {emptyStateMessage}
          </div>
        )}
      </div>

      {/* Pagination is only needed when the rows span more than one page. */}
      {serverTotalPages > 1 && (
        <nav className={styles.pagination} aria-label="Shelf rows pages">
          <button type="button" onClick={() => {
            const next = Math.max(0, urlQuery.page - 1);
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set("page", String(next));
            setSearchParams(nextParams);
          }} disabled={urlQuery.page === 0} aria-label="Previous page">
            <ArrowLeft size={16} />
          </button>
          <span>Page {urlQuery.page + 1} of {serverTotalPages}</span>
          <button type="button" onClick={() => {
            const next = Math.min(serverTotalPages - 1, urlQuery.page + 1);
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set("page", String(next));
            setSearchParams(nextParams);
          }} disabled={urlQuery.page >= serverTotalPages - 1} aria-label="Next page">
            <ArrowRight size={16} />
          </button>
        </nav>
      )}

      {/* New books on the all-books route are assigned to the user's first shelf. */}
      {isAddBookOpen && isOwner && (
        <Modal onClose={closeAddBook} size="wide" closeOnBackdrop={false} panelClassName={styles.bookModal} ariaLabel="Add a book">
          <AddOrEditBook
            actionType="add"
            BookShelfId={isAllBooks ? currentUserShelves[0]?.id : shelfId}
            onCreateBook={saveBookToShelf}
            onSaveExistingBooks={saveExistingBooksToShelf}
            onCancel={closeAddBook}
          />
        </Modal>
      )}
      {isShelfEditOpen && shelf && isOwner && !isAllBooks && (
        <Modal onClose={() => setIsShelfEditOpen(false)} size="wide" panelClassName={styles.bookModal} ariaLabel="Edit shelf name">
          <AddOrEditShelf
            shelf={shelf}
            onSave={async (name) => {
              try {
                await dispatch(updateOwnShelf({ id: shelf.id, name })).unwrap();
              } catch (error) {
                throw new Error(getUiErrorMessage(error), { cause: error });
              }
              notifyToast("Shelf name updated.");
              setIsShelfEditOpen(false);
            }}
            onCancel={() => setIsShelfEditOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
}