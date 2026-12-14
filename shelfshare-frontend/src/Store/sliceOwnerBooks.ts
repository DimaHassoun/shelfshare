import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { toUiError, type UiError } from "../api/http.ts";
import { fetchOwnerBooks, fetchOwnerBookCount, type BooksQuery } from "../api/bookApi.ts";
import type { RootState } from "./store.ts";
import type { Book } from "../types/book.ts";
import { BOOKS_PAGE_SIZE } from "../api/dto.ts";

type Status = "idle" | "loading" | "succeeded" | "failed";

type State = {
  /** null until the first answer; then the server's number (kept while a refresh runs). */
  total: number | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  /** Only the response of the latest request may change the state. */
  requestId: string | null;
  error: UiError | null;
  /** Every book the user owns, whatever shelves it is on (the "All books" page). */
  items: Book[];
  page: number;
  size: number;
  listTotal: number;
  totalPages: number;
  listStatus: Status;
  listRequestId: string | null;
  listError: UiError | null;
  /** The query of the last list load, so other code can reload the open page with the same filters. */
  listQuery: BooksQuery | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };

const initialState: State = {
  total: null, status: "idle", requestId: null, error: null,
  items: [], page: 0, size: BOOKS_PAGE_SIZE, listTotal: 0, totalPages: 0,
  listStatus: "idle", listRequestId: null, listError: null, listQuery: null,
};

/** Reloads how many books the user owns. Call it again after any change to the number of books. */
export const loadOwnerBookCount = createAsyncThunk<number, void, { rejectValue: UiError }>(
  "ownerBooks/loadCount",
  async (_, { signal, rejectWithValue }) => {
    try {
      return await fetchOwnerBookCount(signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

/** Loads one paged, filtered owner-book page (GET /api/books/mine). */
export const loadOwnerBooks = createAsyncThunk<
  Awaited<ReturnType<typeof fetchOwnerBooks>>,
  BooksQuery | undefined,
  { rejectValue: UiError }
>(
  "ownerBooks/loadList",
  async (query, { signal, rejectWithValue }) => {
    try {
      return await fetchOwnerBooks(query, signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

const slice = createSlice({
  name: "ownerBooks",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // ---- count ----
      .addCase(loadOwnerBookCount.pending, (s, a) => {
        s.requestId = a.meta.requestId;
        s.status = "loading";
        s.error = null; // total stays: the old number is shown during a refresh
      })
      .addCase(loadOwnerBookCount.fulfilled, (s, a) => {
        if (a.meta.requestId !== s.requestId) return; // a newer request is already running
        s.status = "succeeded";
        s.total = a.payload;
      })
      .addCase(loadOwnerBookCount.rejected, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        if (a.meta.aborted) { s.status = s.total === null ? "idle" : "succeeded"; return; }
        s.status = "failed";
        s.error = a.payload ?? SERVER_ERROR;
      })
      // ---- list ----
      .addCase(loadOwnerBooks.pending, (s, a) => {
        s.listRequestId = a.meta.requestId;
        s.listQuery = a.meta.arg ?? null;
        // First load shows "loading"; a refresh keeps the old rows on screen.
        if (s.listStatus !== "succeeded") s.listStatus = "loading";
        s.listError = null;
      })
      .addCase(loadOwnerBooks.fulfilled, (s, a) => {
        if (a.meta.requestId !== s.listRequestId) return;
        s.listStatus = "succeeded";
        s.items = a.payload.items;
        s.page = a.payload.page;
        s.size = a.payload.size;
        s.listTotal = a.payload.total;
        s.totalPages = a.payload.totalPages;
      })
      .addCase(loadOwnerBooks.rejected, (s, a) => {
        if (a.meta.requestId !== s.listRequestId) return;
        if (a.meta.aborted) { s.listStatus = s.items.length ? "succeeded" : "idle"; return; }
        s.listError = a.payload ?? SERVER_ERROR;
        // A failed refresh keeps the old rows; a failed first load is "failed".
        s.listStatus = s.items.length ? "succeeded" : "failed";
      });
  },
});

export default slice.reducer;

export const selectOwnerBookCount = (state: RootState) => state.ownerBooks.total;
export const selectOwnerBookCountStatus = (state: RootState) => state.ownerBooks.status;
export const selectOwnerBooks = (state: RootState) => state.ownerBooks.items;
export const selectOwnerBooksStatus = (state: RootState) => state.ownerBooks.listStatus;
export const selectOwnerBooksError = (state: RootState) => state.ownerBooks.listError;
export const selectOwnerBooksPage = createSelector(
  [
    (state: RootState) => state.ownerBooks.page,
    (state: RootState) => state.ownerBooks.size,
    (state: RootState) => state.ownerBooks.listTotal,
    (state: RootState) => state.ownerBooks.totalPages,
  ],
  (page, size, total, totalPages) => ({ page, size, total, totalPages }),
);