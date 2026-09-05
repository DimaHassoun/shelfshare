/* *Created By Dima H App BookShelf */
import { mockUsers } from "../data/mockUsers.ts"
import { createSelector, createSlice } from "@reduxjs/toolkit"
import type { UserIdBrand } from "../types/brand.ts";
import type { user } from "../types/users.ts";
import type { Book } from "../types/book.ts";


const initialState = { mockUsers };

const usersSlice = createSlice({
    name: "users",
    initialState,
    reducers: {
        /* profile */
        updateUser: (state, action) => {
            const { userId, changes } = action.payload;
            const currentUser = state.mockUsers.find((user) => user.id === userId);

            if (currentUser) {
                Object.assign(currentUser, changes);
            }
        },
        updateUserImage: (state, action) => {
            const { userId, image } = action.payload;
            const user = state.mockUsers.find((user: typeof mockUsers[number]) => user.id === userId);
            if (user) user.image = image;
        },
       
    },
});
export const { updateUserImage,updateUser} = usersSlice.actions;
export default usersSlice.reducer;

export const getUserInfoById = (state: any, userId: UserIdBrand) => {
    const user = state.mockUsers.find((user: typeof mockUsers[number]) => user.id === userId);
    return user || null;
};

export const selectUserByUsername = createSelector(
    [
        (state: { mockUsers: user[] }) => state.mockUsers,
        (_state: { mockUsers: user[] }, username: string | undefined) => username,
    ],
    (users: user[], username: string | undefined) =>
        username ? users.find((entry) => entry.username === username) : undefined,
);

type DiscoverRootState = {
    users: { mockUsers: user[] };
    books: { mockBooks: Book[] };
};

export type DiscoverLibrary = {
    owner: user;
    books: Book[];
};

export const selectDiscoverLibraries = createSelector(
    [
        (state: DiscoverRootState) => state.users.mockUsers,
        (state: DiscoverRootState) => state.books.mockBooks,
        (_state: DiscoverRootState, search: string) => search.trim().toLowerCase(),
    ],
    (users: user[], books: Book[], search: string): DiscoverLibrary[] =>
        users
            .map((owner) => ({
                owner,
                books: books.filter((book) => book.ownerId === owner.id),
            }))
            .filter(({ books: ownerBooks }) =>
                !search || ownerBooks.some((book) => book.title.toLowerCase().includes(search)),
            ),
);