/* *Created By Dima H App BookShelf */
import { mockBooks } from "../data/mockBooks.ts"
import { createSlice } from "@reduxjs/toolkit"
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
        removeBook: (state, action) => {
            const id = action.payload;
            //put evrything that is not thid want to remove id in the intems list
            state.mockBooks = state.mockBooks.filter((i) => i.id !== id);
        }, 
    },
});
export const {addBook,removeBook}= booksSlice.actions;
export default booksSlice.reducer;


