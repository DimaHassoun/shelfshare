import { createAsyncThunk, type ThunkDispatch, type UnknownAction } from "@reduxjs/toolkit";
import { ApiError, toUiError, type UiError } from "../api/http.ts";
import { deleteBookById, putBook } from "../api/bookApi.ts";
import { deleteBookFromShelf, postMoveBook } from "../api/booksShelfApi.ts";
import type { Book, NewBook } from "../types/book.ts";
import type { BookIdBrand, ShelfIdBrand } from "../types/brand.ts";
import { ALL_BOOKS_SHELF_ID } from "../constants/shelves.ts";
import type { RootState } from "./store.ts";
import { loadOwnShelves } from "./sliceOwnShelves.ts";
import { loadOwnerBookCount, loadOwnerBooks } from "./sliceOwnerBooks.ts";
import { loadShelfBooks } from "./sliceBooksShelf.ts";

type Api = {
  dispatch: ThunkDispatch<RootState, unknown, UnknownAction>;
  getState: () => RootState;
};

type ThunkConfig = { state: RootState; rejectValue: UiError };

/**
 * Refreshes what a book change can affect. Only the page that is open reloads, with its own
 * stored query; the other pages reload when they are opened.
 * loadOwnShelves also refreshes the shelf counts and the library-page previews.
 */
function refreshAfterBookChange({ dispatch, getState }: Api, shelfId: ShelfIdBrand, countChanged: boolean) {
  const state = getState();
  dispatch(loadOwnShelves());
  if (countChanged) dispatch(loadOwnerBookCount());
  if (shelfId === ALL_BOOKS_SHELF_ID) {
    dispatch(loadOwnerBooks(state.ownerBooks.listQuery ?? undefined));
  } else if (state.booksShelf.shelfId === shelfId) {
    dispatch(loadShelfBooks({ shelfId, query: state.booksShelf.query ?? undefined }));
  }
}

/** A 404 on a delete means the thing is already gone, so the goal is reached. */
const isNotFound = (error: unknown) => error instanceof ApiError && error.kind === "notFound";

/** PUT /api/books/{id}. shelfId is only the page the user is on (decides what reloads). */
export const updateBook = createAsyncThunk<
  Book,
  { bookId: BookIdBrand; book: NewBook; shelfId: ShelfIdBrand },
  ThunkConfig
>("books/update", async ({ bookId, book, shelfId }, api) => {
  let updated: Book;
  try {
    updated = await putBook(bookId, book);
  } catch (error) {
    return api.rejectWithValue(toUiError(error));
  }
  refreshAfterBookChange(api, shelfId, false);
  return updated;
});

/** DELETE /api/books/{id}: the book and all its shelf links (ON DELETE CASCADE). */
export const deleteBook = createAsyncThunk<
  void,
  { bookId: BookIdBrand; shelfId: ShelfIdBrand },
  ThunkConfig
>("books/delete", async ({ bookId, shelfId }, api) => {
  try {
    await deleteBookById(bookId);
  } catch (error) {
    if (!isNotFound(error)) return api.rejectWithValue(toUiError(error));
  }
  refreshAfterBookChange(api, shelfId, true);
});

/** DELETE /api/shelves/{shelfId}/books/{bookId}: 409 LAST_SHELF when it is the book's only shelf. */
export const unlinkBookFromShelf = createAsyncThunk<
  void,
  { bookId: BookIdBrand; shelfId: ShelfIdBrand },
  ThunkConfig
>("books/unlinkFromShelf", async ({ bookId, shelfId }, api) => {
  try {
    await deleteBookFromShelf(shelfId, bookId);
  } catch (error) {
    if (!isNotFound(error)) return api.rejectWithValue(toUiError(error));
  }
  refreshAfterBookChange(api, shelfId, false);
});

/**
 * POST /api/shelves/books/{bookId}/move: 204, 404, or 409 BOOK_ALREADY_ON_SHELF / SAME_SHELF.
 * Only the shelf the book left (the open page) reloads. A 404 still refreshes, because the
 * book or shelf is gone and the page on screen is stale, but it is NOT a success.
 */
export const moveBook = createAsyncThunk<
  void,
  { bookId: BookIdBrand; fromShelfId: ShelfIdBrand; toShelfId: ShelfIdBrand },
  ThunkConfig
>("books/move", async ({ bookId, fromShelfId, toShelfId }, api) => {
  try {
    await postMoveBook(bookId, fromShelfId, toShelfId);
  } catch (error) {
    if (isNotFound(error)) refreshAfterBookChange(api, fromShelfId, false);
    return api.rejectWithValue(toUiError(error));
  }
  refreshAfterBookChange(api, fromShelfId, false);
});