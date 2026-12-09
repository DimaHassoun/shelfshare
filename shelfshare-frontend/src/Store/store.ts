import { combineReducers, configureStore, type UnknownAction } from "@reduxjs/toolkit"
import shelfsbooksSliceReducer from "./sliceBookShelf"
import booksSlicereducer from "./sliceBook"
import shelfsSliceReducer from "./sliceShelf"
import locationsSliceReducer from "./sliceLocation"
import usersSliceReducer from "./sliceUsers"
import sidebarSliceReducer from "./sliceSideBar"
import ownShelvesReducer from "./sliceOwnShelves.ts";
import authReducer, { sessionEnded } from "./sliceAuth.ts";
import usersProfileReducer from "./sliceUsersProfile.ts";
import connectionReducer from "./sliceConnection.ts";

const appReducer = combineReducers({
    linkBookSelf: shelfsbooksSliceReducer,
    books: booksSlicereducer,
    shelfs: shelfsSliceReducer,
    locations: locationsSliceReducer,
    users: usersSliceReducer,
    sidebar: sidebarSliceReducer,
    ownShelves: ownShelvesReducer,
    auth: authReducer,
    usersProfile: usersProfileReducer,
    connection: connectionReducer,
});

/**
 * When the session ends, every slice starts again from its initial state, so nothing of the
 * previous user stays in memory. The auth slice handles the same action and becomes "anonymous".
 */
const rootReducer = (state: ReturnType<typeof appReducer> | undefined, action: UnknownAction) =>
    action.type === sessionEnded.type ? appReducer(undefined, action) : appReducer(state, action);

export const store = configureStore({
    reducer: rootReducer,
    devTools: import.meta.env.DEV,
});

export type RootState = ReturnType<typeof appReducer>;
export type AppDispatch = typeof store.dispatch;
export type AppThunk<ReturnType = void> = (dispatch: AppDispatch, getState: () => RootState) => ReturnType;