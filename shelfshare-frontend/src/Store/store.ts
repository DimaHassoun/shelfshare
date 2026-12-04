import { configureStore } from "@reduxjs/toolkit"
import shelfsbooksSliceReducer from "./sliceBookShelf"
import booksSlicereducer from "./sliceBook"
import shelfsSliceReducer from "./sliceShelf"
import locationsSliceReducer from "./sliceLocation"
import usersSliceReducer from "./sliceUsers"
import sidebarSliceReducer from "./sliceSideBar"
import ownShelvesReducer from "./sliceOwnShelves.ts";

export const store = configureStore({
    reducer:{
        linkBookSelf: shelfsbooksSliceReducer,
        books: booksSlicereducer,
        shelfs: shelfsSliceReducer,
        locations: locationsSliceReducer,
        users:  usersSliceReducer,
        sidebar: sidebarSliceReducer,
        ownShelves: ownShelvesReducer,
    },
    devTools: import.meta.env.DEV,
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppThunk<ReturnType = void> = (dispatch: AppDispatch, getState: () => RootState) => ReturnType;