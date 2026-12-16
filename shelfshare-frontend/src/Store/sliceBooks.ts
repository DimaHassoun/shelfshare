import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { toUiError, type UiError } from "../api/http.ts";
import { fetchBook } from "../api/bookApi.ts";
import type { Book } from "../types/book.ts";
import type { BookIdBrand } from "../types/brand.ts";
import type { RootState } from "./store.ts";

type State = {
  bookId: BookIdBrand | null;
  requestId: string | null;
  item: Book | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: UiError | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };
const initialState: State = { bookId: null, requestId: null, item: null, status: "idle", error: null };

export const getBook = createAsyncThunk<Book, { bookId: BookIdBrand }, { rejectValue: UiError }>(
  "bookDetail/get",
  async ({ bookId }, { signal, rejectWithValue }) => {
    try {
      return await fetchBook(bookId, signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

const slice = createSlice({
  name: "bookDetail",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getBook.pending, (s, a) => {
        if (s.bookId !== a.meta.arg.bookId) s.item = null; // never show the previous book
        s.bookId = a.meta.arg.bookId;
        s.requestId = a.meta.requestId;
        s.status = "loading";
        s.error = null;
      })
      .addCase(getBook.fulfilled, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        s.status = "succeeded";
        s.item = a.payload;
      })
      .addCase(getBook.rejected, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        if (a.meta.aborted) { s.status = "idle"; return; }
        s.status = "failed";
        s.item = null;
        s.error = a.payload ?? SERVER_ERROR;
      });
  },
});

export default slice.reducer;

export const selectBook = (state: RootState, bookId: BookIdBrand) =>
  state.bookDetail.bookId === bookId ? state.bookDetail.item : null;
export const selectBookStatus = (state: RootState, bookId: BookIdBrand) =>
  state.bookDetail.bookId === bookId ? state.bookDetail.status : "idle";
export const selectBookError = (state: RootState, bookId: BookIdBrand) =>
  state.bookDetail.bookId === bookId ? state.bookDetail.error : null;