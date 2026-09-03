/* *Created By Dima H App BookShelf */
import { mockUsers } from "../data/mockUsers.ts"
import { createSlice } from "@reduxjs/toolkit"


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

export const getUserInfoById = (state: any, userId: string) => {
    const user = state.mockUsers.find((user: typeof mockUsers[number]) => user.id === userId);
    return user || null;
}