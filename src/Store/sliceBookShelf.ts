/* *Created By Dima H App BookShelf */
import { mockBookShelf } from "../data/mockBookShelf.ts";
import { createSelector, createSlice } from "@reduxjs/toolkit";
import type { ShelfIdBrand, UserIdBrand } from "../types/brand.ts";
import type { Book } from "../types/book.ts";
import type { Shelf } from "../types/shelf.ts";
import type { shelfBookLink } from "../types/shelfBookLink.ts";

const initialState = { mockBookShelf };

const shelfsbooksSlice = createSlice({
  name: "bookShelfs",
  initialState,
  reducers: {
    addBookToShelf: (state, action) => {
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
    removeBookFromShelf: (state, action) => {
      state.mockBookShelf = state.mockBookShelf.filter(
        (i) => !(i.bookId === action.payload.bookId && i.shelfId === action.payload.shelfId)
      );
    },
    UpdateBookShelfLink: (state, action) => {
      const { bookId, oldShelfId, newShelfId } = action.payload;
      state.mockBookShelf = state.mockBookShelf.filter(
        (link) => !(link.bookId === bookId && link.shelfId === oldShelfId),
      );
      const existing = state.mockBookShelf.find(
        (link) => link.bookId === bookId && link.shelfId === newShelfId,
      );
      if (!existing) state.mockBookShelf.push({ bookId, shelfId: newShelfId });
    },

  },
});

export const { addBookToShelf, removeBookFromShelf, UpdateBookShelfLink } = shelfsbooksSlice.actions;
export default shelfsbooksSlice.reducer;

type BookShelfRootState = {
  linkBookSelf: {
    mockBookShelf: shelfBookLink[];
  };
  books: {
    mockBooks: Book[];
  };
  shelfs: {
    mockShelves: Shelf[];
  };
};

export const selectBookCountByShelfId = createSelector(
  [
    (state: BookShelfRootState) => state.linkBookSelf.mockBookShelf,
    (_state: BookShelfRootState, shelfId: ShelfIdBrand) => shelfId,
  ],
  (links: shelfBookLink[], shelfId: ShelfIdBrand) =>
    links.filter((link) => link.shelfId === shelfId).length,
);

export const selectBookCountsByShelfId = createSelector(
  [(state: BookShelfRootState) => state.linkBookSelf.mockBookShelf],
  (links: shelfBookLink[]) =>
    links.reduce<Record<string, number>>((counts, link) => {
      counts[link.shelfId] = (counts[link.shelfId] ?? 0) + 1;
      return counts;
    }, {}),
);

export const selectBooksFormShelf = createSelector(
  [
    (state: BookShelfRootState) => state.books.mockBooks,
    (state: BookShelfRootState) => state.linkBookSelf.mockBookShelf,
    (_state: BookShelfRootState, shelfId: ShelfIdBrand) => shelfId,
    (_state: BookShelfRootState, _shelfId: ShelfIdBrand, userId: UserIdBrand) => userId,
    (_state: BookShelfRootState, _shelfId: ShelfIdBrand, _userId: UserIdBrand, isAllBooks: boolean) => isAllBooks,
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
    (state: BookShelfRootState) => state.shelfs.mockShelves,
    (state: BookShelfRootState) => state.books.mockBooks,
    (state: BookShelfRootState) => state.linkBookSelf.mockBookShelf,
    (_state: BookShelfRootState, userId: UserIdBrand) => userId,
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













