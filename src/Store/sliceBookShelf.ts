/* *Created By Dima H App BookShelf */
import { mockBookShelf } from "../data/mockBookShelf.ts";
import {  createSlice } from "@reduxjs/toolkit";
import type { ShelfIdBrand } from "../types/brand.ts";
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
    returnAllBooksFromShelf: (state, action) => {
      state.mockBookShelf = state.mockBookShelf.filter(
        (i) => i.shelfId !== action.payload.shelfId
      );
    }
  },
});

export const { addBookToShelf, removeBookFromShelf, returnAllBooksFromShelf } = shelfsbooksSlice.actions;
export default shelfsbooksSlice.reducer;

/* export const makeSelectBookCount = (shelfId: ShelfIdBrand) =>
  createSelector(
    (state: any) => state.linkBookSelf.mockBookShelf,
    (mockBookShelf: shelfBookLink[]) =>
      mockBookShelf.filter((bookshelf) => bookshelf.shelfId === shelfId).length
  ); */

export const selectBookCount = (state: any, shelfId: ShelfIdBrand) =>
  state.linkBookSelf.mockBookShelf.filter(
    (bookshelf: shelfBookLink) => bookshelf.shelfId === shelfId
  ).length;


