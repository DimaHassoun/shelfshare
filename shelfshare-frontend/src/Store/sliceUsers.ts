/* *Created By Dima H App BookShelf */
import { mockUsers } from "../data/mockUsers.ts"
import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { UserIdBrand } from "../types/brand.ts";
import type { User } from "../types/users.ts";
import type { Book } from "../types/book.ts";
import type { AppThunk, RootState } from "./store.ts";
import { removeLocation } from "./sliceLocation.ts";

type UpdateUserPayload = {
    userId: UserIdBrand;
    changes: Partial<Omit<User, "id" | "passward">>;
};

type UpdateUserImagePayload = {
    userId: UserIdBrand;
    image: string;
};

const initialState = { mockUsers };

const usersSlice = createSlice({
    name: "users",
    initialState,
    reducers: {
        /* profile */
        updateUser: (state, action: PayloadAction<UpdateUserPayload>) => {
            const { userId, changes } = action.payload;
            const currentUser = state.mockUsers.find((user) => user.id === userId);

            if (currentUser) {
                Object.assign(currentUser, changes);
            }
        },
        updateUserImage: (state, action: PayloadAction<UpdateUserImagePayload>) => {
            const { userId, image } = action.payload;
            const user = state.mockUsers.find((user) => user.id === userId);
            if (user) user.image = image;
        },
       
    },
    extraReducers: (builder) => {
        builder.addCase(removeLocation, (state, action) => {
            state.mockUsers.forEach((user) => {
                if (user.publicLocationId === action.payload) user.publicLocationId = undefined;
            });
        });
    },
});
export const { updateUserImage,updateUser} = usersSlice.actions;
export default usersSlice.reducer;

export const setPublicLocation = (payload: {
    userId: UserIdBrand;
    locationId?: User["publicLocationId"];
    changes?: Partial<Omit<User, "id" | "passward" | "publicLocationId">>;
}): AppThunk => (dispatch) => {
    dispatch(updateUser({
        userId: payload.userId,
        changes: { ...payload.changes, publicLocationId: payload.locationId },
    }));
};

export const selectUserById = (state: RootState, userId: UserIdBrand) => {
    const user = state.users.mockUsers.find((entry) => entry.id === userId);
    return user || null;
};

export const selectCurrentUserId = (state: RootState): UserIdBrand => {
    void state;
    return "1" as UserIdBrand;
};

export const selectUserByUsername = createSelector(
    [
        (state: RootState) => state.users.mockUsers,
        (_state: RootState, username: string | undefined) => username,
    ],
    (users: User[], username: string | undefined) =>
        username ? users.find((entry) => entry.username === username) : undefined,
);

export type DiscoverLibrary = {
    owner: User;
    books: Book[];
};

export const selectDiscoverLibraries = createSelector(
    [
        (state: RootState) => state.users.mockUsers,
        (state: RootState) => state.books.mockBooks,
        (_state: RootState, search: string) => search.trim().toLowerCase(),
    ],
    (users: User[], books: Book[], search: string): DiscoverLibrary[] =>
        users
            .map((owner) => ({
                owner,
                books: books.filter((book) => book.ownerId === owner.id),
            }))
            .filter(({ books: ownerBooks }) =>
                !search || ownerBooks.some((book) => book.title.toLowerCase().includes(search)),
            ),
);