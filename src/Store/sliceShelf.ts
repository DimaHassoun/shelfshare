/* *Created By Dima H App BookShelf */
import { mockShelves } from "../data/mockShelf.ts"
import { createSelector, createSlice } from "@reduxjs/toolkit"
import type { Shelf } from "../types/shelf.ts";
import type { ShelfIdBrand, UserIdBrand } from "../types/brand.ts";


const initialState = { mockShelves };

const shelfsSlice = createSlice({
    name: "shelfs",
    initialState,
    reducers: {
        addShelf: (state, action) => {
            const existing = state.mockShelves.find((entry) => entry.id === action.payload.id);
            const shelfToAdd = action.payload;
            if (!existing && shelfToAdd.id && shelfToAdd.name && shelfToAdd.ownerId) {
                state.mockShelves.push(shelfToAdd);
            }
        },
        updateShelf: (state, action) => {
            const shelf = state.mockShelves.find((entry) => entry.id === action.payload.id);
            if (shelf) shelf.name = action.payload.name;
        },
        removeShelf: (state, action) => {
            const shelfIdToRemove = action.payload;
            state.mockShelves = state.mockShelves.filter((shelf) => shelf.id !== shelfIdToRemove);
        },

    },
});

export const { addShelf, updateShelf, removeShelf } = shelfsSlice.actions;
export default shelfsSlice.reducer;

//selectors
export const selectUserIdOfShelf = (state: any) => {
    const shelf = state.mockShelves.find((shelf:Shelf) => shelf.id === state.shelfId);
    return shelf ? shelf.ownerId : null;
}

export const selectShelfById = (
  state: any,
  shelfId: ShelfIdBrand
): Shelf | undefined =>
  state.shelfs.mockShelves.find(
    (entry: Shelf) => entry.id === shelfId
  );

export const selectShelvesByUserId = createSelector(
    [
        (state: any) => state.shelfs.mockShelves,
        (_state: any, userId: UserIdBrand) => userId,
    ],
    (shelves: Shelf[], userId: UserIdBrand) =>
        shelves.filter((shelf) => shelf.ownerId === userId),
);


