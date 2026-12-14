import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { toUiError, type UiError } from "../api/http.ts";
import { fetchShelfBooks, postBookOnShelf, putBookOnShelf } from "../api/booksShelfApi.ts";
import type { Book, NewBook } from "../types/book.ts";
import type { ShelfIdBrand } from "../types/brand.ts";
import type { RootState } from "./store.ts";
import { loadOwnShelves } from "./sliceOwnShelves.ts";
import { loadOwnerBookCount, loadOwnerBooks } from "./sliceOwnerBooks.ts";
import type { ShelfBooksQuery } from "../api/booksShelfApi.ts";
import { BOOKS_PAGE_SIZE } from "../api/dto.ts";

type Status = "idle" | "loading" | "succeeded" | "failed";

type State = {
  status: Status;
  /** The shelf the items belong to. Set when loading STARTS. */
  shelfId: ShelfIdBrand | null;
  /** Only the response of this request may change the state (stale and aborted ones are ignored). */
  requestId: string | null;
  items: Book[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
  error: UiError | null;
  pendingCreate: boolean;
  /** The query of the last load, so a book change can reload the open page with the same filters. */
  query: ShelfBooksQuery | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };

const initialState: State = {
  status: "idle", shelfId: null, requestId: null, items: [],
  page: 0, size: BOOKS_PAGE_SIZE, total: 0, totalPages: 0,
   error: null, pendingCreate: false, query: null,
};

/** Loads one filtered shelf page. */
export const loadShelfBooks = createAsyncThunk<
  Awaited<ReturnType<typeof fetchShelfBooks>>,
  { shelfId: ShelfIdBrand; query?: ShelfBooksQuery },
  { state: RootState; rejectValue: UiError }
>(
  "booksShelf/load",
  async ({ shelfId, query }, { signal, rejectWithValue }) => {
    try {
      return await fetchShelfBooks(shelfId, query, signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

// craete book on shelf
export const createBookOnShelf = createAsyncThunk<
  Book,
  { shelfId: ShelfIdBrand; book: NewBook; query?: ShelfBooksQuery; isAllBooks?: boolean },
  { state: RootState; rejectValue: UiError }
>(
  "booksShelf/create",
  async ({ shelfId, book, query, isAllBooks }, { dispatch, rejectWithValue }) => {
    try {
      const created = await postBookOnShelf(shelfId, book);
      dispatch(loadOwnShelves());      // the sidebar shelf bookCount comes from the server
      dispatch(loadOwnerBookCount());  // and so does the total number of books
      // Only the page that is open reloads; the other one reloads when it is opened.
      if (isAllBooks) dispatch(loadOwnerBooks(query));
      else dispatch(loadShelfBooks({ shelfId, query }));
      return created;
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

/**
 * Puts existing books on a shelf, one request per book (the server call is idempotent).
 * Resolves with how many were placed and how many failed; rejects only when none could be placed.
 * The number of books the user owns does not change, only the shelf contents and shelf counts.
 */
export const placeBooksOnShelf = createAsyncThunk<
  { placed: number; failed: number },
  { shelfId: ShelfIdBrand; bookIds: string[]; query?: ShelfBooksQuery; isAllBooks?: boolean },
  { state: RootState; rejectValue: UiError }
>(
  "booksShelf/place",
  async ({ shelfId, bookIds, query, isAllBooks }, { dispatch, getState, rejectWithValue }) => {
    let placed = 0;
    let firstError: UiError | null = null;

    for (const bookId of bookIds) {
      try {
        await putBookOnShelf(shelfId, bookId);
        placed++;
      } catch (error) {
        const uiError = toUiError(error);
        firstError ??= uiError;
        // No point in sending the rest when the server cannot be reached or the session is gone.
        if (uiError.kind === "network" || uiError.kind === "unauthorized" || uiError.kind === "rateLimited") break;
      }
    }

    if (placed > 0) {
      dispatch(loadOwnShelves()); // sidebar bookCount per shelf
      // Refresh the shelf page only if it is the shelf that is currently loaded.
      if (getState().booksShelf.shelfId === shelfId) dispatch(loadShelfBooks({ shelfId, query }));
      if (isAllBooks) dispatch(loadOwnerBooks(query));
    }
    if (placed === 0 && firstError) return rejectWithValue(firstError);
    return { placed, failed: bookIds.length - placed };
  },
);

const slice = createSlice({
  name: "booksShelf",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadShelfBooks.pending, (s, a) => {
        if (s.shelfId !== a.meta.arg.shelfId) {
          // Another shelf: drop the rows AND the paging numbers of the previous one.
          s.items = [];
          s.page = 0;
          s.size = BOOKS_PAGE_SIZE;
          s.total = 0;
          s.totalPages = 0;
        } // same shelf: keep rows while refreshing
        s.shelfId = a.meta.arg.shelfId;
        s.query = a.meta.arg.query ?? null;
        s.requestId = a.meta.requestId;
        s.status = "loading";
        s.error = null;
      })
      .addCase(loadShelfBooks.fulfilled, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        s.status = "succeeded";
        s.items = a.payload.items;
        s.page = a.payload.page;
        s.size = a.payload.size;
        s.total = a.payload.total;
        s.totalPages = a.payload.totalPages;
      })
      .addCase(loadShelfBooks.rejected, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        if (a.meta.aborted) { s.status = "idle"; return; } // the page left: not an error
        s.status = "failed";
        s.error = a.payload ?? SERVER_ERROR;
      })
      .addCase(createBookOnShelf.pending, (s) => { s.pendingCreate = true; })
      .addCase(createBookOnShelf.fulfilled, (s) => {
        s.pendingCreate = false;
      })
      .addCase(createBookOnShelf.rejected, (s) => { s.pendingCreate = false; });
  },
});

export default slice.reducer;

// Selectors return primitives or one shared constant, never a fresh object or array.
const EMPTY: Book[] = [];
export const selectShelfBooks = (state: RootState, shelfId: ShelfIdBrand) =>
  state.booksShelf.shelfId === shelfId ? state.booksShelf.items : EMPTY;
export const selectShelfBooksStatus = (state: RootState, shelfId: ShelfIdBrand): Status =>
  state.booksShelf.shelfId === shelfId ? state.booksShelf.status : "idle";
export const selectShelfBooksError = (state: RootState, shelfId: ShelfIdBrand) =>
  state.booksShelf.shelfId === shelfId ? state.booksShelf.error : null;
const EMPTY_PAGE = { page: 0, size: BOOKS_PAGE_SIZE, total: 0, totalPages: 0 };
export const selectShelfBooksPage = createSelector(
  [
    (state: RootState) => state.booksShelf.shelfId,
    (state: RootState) => state.booksShelf.page,
    (state: RootState) => state.booksShelf.size,
    (state: RootState) => state.booksShelf.total,
    (state: RootState) => state.booksShelf.totalPages,
    (_state: RootState, shelfId: ShelfIdBrand) => shelfId,
  ],
  (loadedShelfId, page, size, total, totalPages, shelfId) =>
    loadedShelfId === shelfId ? { page, size, total, totalPages } : EMPTY_PAGE,
);

export const selectBookCreatePending = (state: RootState) => state.booksShelf.pendingCreate;