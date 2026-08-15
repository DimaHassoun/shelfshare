/* *Created By Dima H App BookShelf */
import { mockShelves } from "../data/mockShelf.ts"
import { createSlice } from "@reduxjs/toolkit"


const initialState = { mockShelves };

const shelfsSlice = createSlice({
    name: "shelfs",
    initialState,
    reducers: {
    },
});
export const {} = shelfsSlice.actions;
export default shelfsSlice.reducer;