/* *Created By Dima H App BookShelf */
import { mockBooks } from "../data/mockBooks.ts"
import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { BookIdBrand, ShelfIdBrand, UserIdBrand } from "../types/brand.ts";
import type { Book, NewBook } from "../types/book.ts";
import type { AppThunk, RootState } from "./store.ts";
import { addBooksToShelf, removeBookFromAllShelves } from "./sliceBookShelf.ts";
const initialState = { mockBooks };

function createBookRecord(book: NewBook, ownerId: UserIdBrand): Book {
    const id = `book-${crypto.randomUUID()}` as BookIdBrand;
    if (book.status === "sale") {
        return { ...book, id, ownerId, status: "sale", price: book.price ?? "$0" };
    }
    const { price, ...bookDetails } = book;
    void price;
    return { ...bookDetails, id, ownerId, status: book.status };
}

const booksSlice = createSlice({
    name: "books",
    initialState,
    reducers: {
        addBook: {
            prepare: (payload: { book: NewBook; ownerId: UserIdBrand }) => ({
                payload: createBookRecord(payload.book, payload.ownerId),
            }),
            reducer: (state, action: PayloadAction<Book>) => {
                const prod = action.payload;
                const existing = state.mockBooks.find((item) => item.id === prod.id);
                if (!existing) state.mockBooks.push(prod);
            },
        },
        updateBook: (state, action: PayloadAction<Book>) => {
            const index = state.mockBooks.findIndex((book) => book.id === action.payload.id);
            if (index !== -1) state.mockBooks[index] = action.payload;
        },
        removeBook: (state, action: PayloadAction<Book["id"]>) => {
            const id = action.payload;
            //put evrything that is not thid want to remove id in the intems list
            state.mockBooks = state.mockBooks.filter((i) => i.id !== id);
        }, 
    },
});
export const {addBook, updateBook, removeBook}= booksSlice.actions;
export default booksSlice.reducer;

export const createBook = (payload: {
    book: NewBook;
    ownerId: UserIdBrand;
    shelfId: ShelfIdBrand;
}): AppThunk => (dispatch) => {
    const createdBook = dispatch(addBook({ book: payload.book, ownerId: payload.ownerId }));
    dispatch(addBooksToShelf({ bookIds: [createdBook.payload.id], shelfId: payload.shelfId }));
};

export const deleteBook = (bookId: Book["id"]): AppThunk => (dispatch) => {
    dispatch(removeBookFromAllShelves(bookId));
    dispatch(removeBook(bookId));
};

//selectors
export const selectAllBooksByUserId = createSelector(
    [
        (state: RootState) => state.books.mockBooks,
        (_state: RootState, userId: UserIdBrand) => userId,
    ],
    (books: Book[], userId: UserIdBrand) =>
        books.filter((book) => book.ownerId === userId),
);
export const selectBookCountByUserID = (state: RootState, userId: UserIdBrand) =>
    selectAllBooksByUserId(state, userId).length;
