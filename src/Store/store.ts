import { configureStore } from "@reduxjs/toolkit"
import shelfsbooksSliceReducer from "./sliceBookShelf"
import booksSlicereducer from "./sliceBook"
import shelfsSliceReducer from "./sliceShelf"
import usersSliceReducer from "./sliceUsers"

export const store = configureStore({
    reducer:{
        linkBookSelf: shelfsbooksSliceReducer,
        books: booksSlicereducer,
        shelfs: shelfsSliceReducer,
        users:  usersSliceReducer,
    },
});