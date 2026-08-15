/* *Created By Dima H App BookShelf */
import { mockUsers } from "../data/mockUsers.ts"
import { createSlice } from "@reduxjs/toolkit"


const initialState = { mockUsers };

const usersSlice = createSlice({
    name: "users",
    initialState,
    reducers: {
    },
});
export const {} = usersSlice.actions;
export default usersSlice.reducer;