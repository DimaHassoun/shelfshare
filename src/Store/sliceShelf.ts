/* *Created By Dima H App BookShelf */
import { mockShelves } from "../data/mockShelf.ts"
import { createSlice } from "@reduxjs/toolkit"
import type { ShelfIdBrand } from "../types/brand.ts";


const initialState = { mockShelves };

const shelfsSlice = createSlice({
    name: "shelfs",
    initialState,
    reducers: {
    },
});
export const returnUserIdOfShelf= (state: any, shelfId: ShelfIdBrand) => {
            const shelf = state.mockShelves.find((shelf: typeof mockShelves[number]) => shelf.id === shelfId);
            return shelf ? shelf.ownerId : null;
        }
export const {} = shelfsSlice.actions;
export default shelfsSlice.reducer;