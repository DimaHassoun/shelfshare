import { configureStore } from "@reduxjs/toolkit"
import shelfsbooksSliceReducer from "./sliceBookShelf"
import booksSlicereducer from "./sliceBook"
import shelfsSliceReducer from "./sliceShelf"
import usersSliceReducer from "./sliceUsers"
import sidebarSliceReducer from "./sliceSideBar"

export const store = configureStore({
    reducer:{
        linkBookSelf: shelfsbooksSliceReducer,
        books: booksSlicereducer,
        shelfs: shelfsSliceReducer,
        users:  usersSliceReducer,
        sidebar: sidebarSliceReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;