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
        addLocation: ((state, action) => {
            const shelf = state.mockShelves.find((entry) => entry.id === action.payload.id);
            if (shelf) shelf.publicLocationId = action.payload.locationId;
        }),
        clearShelfLocation: (state, action) => {
            const shelf = state.mockShelves.find((entry) => entry.id === action.payload);
            if (shelf) delete shelf.publicLocationId;
        },
    },
});

export const { addShelf, updateShelf, removeShelf, addLocation, clearShelfLocation } = shelfsSlice.actions;
export default shelfsSlice.reducer;

type ShelfSelectorState = {
    shelfs: {
        mockShelves: Shelf[];
    };
    shelfId?: ShelfIdBrand;
};

//selectors
export const selectUserIdOfShelf = (state: ShelfSelectorState) => {
    const shelf = state.shelfs.mockShelves.find((entry) => entry.id === state.shelfId);
    return shelf ? shelf.ownerId : null;
}

export const selectShelfById = (
    state: ShelfSelectorState,
    shelfId: ShelfIdBrand
): Shelf | undefined =>
    state.shelfs.mockShelves.find(
        (entry) => entry.id === shelfId
    );

export const selectAllShelves = createSelector(
    [(state: ShelfSelectorState) => state.shelfs.mockShelves],
    (shelves) => shelves
);

export const selectShelvesByUserId = createSelector(
    [
        (state: ShelfSelectorState) => state.shelfs.mockShelves,
        (_state: ShelfSelectorState, userId: UserIdBrand) => userId,
    ],
    (shelves: Shelf[], userId: UserIdBrand) =>
        shelves.filter((shelf) => shelf.ownerId === userId),
);

export const selectShelfNameById = createSelector(
    [
        (state: ShelfSelectorState) => state.shelfs.mockShelves,
        (_state: ShelfSelectorState, shelfId: ShelfIdBrand) => shelfId,
    ],
    (shelves: Shelf[], shelfId: ShelfIdBrand) => {
        const shelf = shelves.find((s) => s.id === shelfId);
        return shelf ? shelf.name : null;
    }
);
