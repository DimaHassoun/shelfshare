/* *Created By Dima H App BookShelf */
import { mockBooks } from "../data/mockBooks.ts"
import { createSelector, createSlice } from "@reduxjs/toolkit"
import type { UserIdBrand } from "../types/brand.ts";
import type { Book } from "../types/book.ts";
const initialState = { mockBooks };

const booksSlice = createSlice({
    name: "books",
    initialState,
    reducers: {
        addBook: (state, action) => {
            const prod = action.payload;
            // this will return the existing item with matching id (if it exists)
            const existing = state.mockBooks.find(i => i.id === prod.id);
            if (!existing) 
           state.mockBooks.push(prod);
        },
        updateBook: (state, action) => {
            const index = state.mockBooks.findIndex((book) => book.id === action.payload.id);
            if (index !== -1) state.mockBooks[index] = action.payload;
        },
        removeBook: (state, action) => {
            const id = action.payload;
            //put evrything that is not thid want to remove id in the intems list
            state.mockBooks = state.mockBooks.filter((i) => i.id !== id);
        }, 
    },
});
export const {addBook, updateBook, removeBook}= booksSlice.actions;
export default booksSlice.reducer;

//selectors
export const selectAllBooksByUserId = createSelector(
    [
        (state: any) => state.books.mockBooks,
        (_state: any , userId: UserIdBrand) => userId,
    ],
    (books: Book[], userId: UserIdBrand) =>
        books.filter((book) => book.ownerId === userId),
);
export const selectBookCountByUserID=(state: any, userId: UserIdBrand) => 
            selectAllBooksByUserId(state,userId).length;



