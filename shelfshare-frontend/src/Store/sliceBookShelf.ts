/* *Created By Dima H App BookShelf */
import { mockBookShelf } from "../data/mockBookShelf.ts";
import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ShelfIdBrand, UserIdBrand } from "../types/brand.ts";
import type { Book } from "../types/book.ts";
import type { Shelf } from "../types/shelf.ts";
import type { shelfBookLink } from "../types/shelfBookLink.ts";
import type { AppThunk, RootState } from "./store.ts";

const initialState = { mockBookShelf };

const shelfsbooksSlice = createSlice({
  name: "bookShelfs",
  initialState,
  reducers: {
    addBookToShelf: (state, action: PayloadAction<shelfBookLink>) => {
      const existing = state.mockBookShelf.find(
        (i) => i.bookId === action.payload.bookId && i.shelfId === action.payload.shelfId
      );

      if (!existing) {
        state.mockBookShelf.push({
          bookId: action.payload.bookId,
          shelfId: action.payload.shelfId,
        });
      }
    },
    removeBookFromShelf: (state, action: PayloadAction<shelfBookLink>) => {
      state.mockBookShelf = state.mockBookShelf.filter(
        (i) => !(i.bookId === action.payload.bookId && i.shelfId === action.payload.shelfId)
      );
    },
    removeBookFromAllShelves: (state, action: PayloadAction<Book["id"]>) => {
      state.mockBookShelf = state.mockBookShelf.filter(
        (link) => link.bookId !== action.payload,
      );
    },
  },
});

export const { addBookToShelf, removeBookFromShelf, removeBookFromAllShelves } = shelfsbooksSlice.actions;
export default shelfsbooksSlice.reducer;

export const addBooksToShelf = (payload: {
  bookIds: Book["id"][];
  shelfId: ShelfIdBrand;
}): AppThunk => (dispatch) => {
  payload.bookIds.forEach((bookId) => dispatch(addBookToShelf({ bookId, shelfId: payload.shelfId })));
};

export const removeFromShelf = (payload: shelfBookLink): AppThunk => (dispatch) => {
  dispatch(removeBookFromShelf(payload));
};

export const selectShelfCountByBookId = createSelector(
  [
    (state: RootState) => state.linkBookSelf.mockBookShelf,
    (_state: RootState, bookId: Book["id"]) => bookId,
  ],
  (links: shelfBookLink[], bookId: Book["id"]) =>
    links.filter((link) => link.bookId === bookId).length,
);

export const selectShelfIdsByBookId = createSelector(
  [
    (state: RootState) => state.linkBookSelf.mockBookShelf,
    (_state: RootState, bookId: Book["id"]) => bookId,
  ],
  (links: shelfBookLink[], bookId: Book["id"]) =>
    links.filter((link) => link.bookId === bookId).map((link) => link.shelfId),
);

export const selectBooksFormShelf = createSelector(
  [
    (state: RootState) => state.books.mockBooks,
    (state: RootState) => state.linkBookSelf.mockBookShelf,
    (_state: RootState, shelfId: ShelfIdBrand) => shelfId,
    (_state: RootState, _shelfId: ShelfIdBrand, userId: UserIdBrand) => userId,
    (_state: RootState, _shelfId: ShelfIdBrand, _userId: UserIdBrand, isAllBooks: boolean) => isAllBooks,
  ],
  (books: Book[], links: shelfBookLink[], shelfId: ShelfIdBrand, userId: UserIdBrand, isAllBooks: boolean) =>
    isAllBooks
      ? books.filter((book) => book.ownerId === userId)
      : links
        .filter((link) => link.shelfId === shelfId)
        .map((link) => books.find((book) => book.id === link.bookId))
        .filter((book): book is Book => Boolean(book)),
);

export const selectShelvesWithBooksByUserId = createSelector(
  [
    (state: RootState) => state.shelfs.mockShelves,
    (state: RootState) => state.books.mockBooks,
    (state: RootState) => state.linkBookSelf.mockBookShelf,
    (_state: RootState, userId: UserIdBrand) => userId,
  ],
  (shelves: Shelf[], books: Book[], links: shelfBookLink[], userId: UserIdBrand) =>
    shelves
      .filter((shelf) => shelf.ownerId === userId)
      .map((shelf) => ({
        shelf,
        Books: links
          .filter((link) => link.shelfId === shelf.id)
          .map((link) => books.find((book) => book.id === link.bookId))
          .filter((book): book is Book => Boolean(book)),
      })),
);










