/* *Created By Dima H App BookShelf */
import { mockShelves } from "../data/mockShelf.ts"
import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { Shelf } from "../types/shelf.ts";
import type { ShelfIdBrand, UserIdBrand } from "../types/brand.ts";
import type { AppThunk, RootState } from "./store.ts";


const initialState = { mockShelves };

const shelfsSlice = createSlice({
    name: "shelfs",
    initialState,
    reducers: {
        addShelf: {
            prepare: (shelf: Omit<Shelf, "id">) => ({
                payload: { ...shelf, id: `shelf-${crypto.randomUUID()}` as ShelfIdBrand },
            }),
            reducer: (state, action: PayloadAction<Shelf>) => {
                const existing = state.mockShelves.find((entry) => entry.id === action.payload.id);
                const shelfToAdd = action.payload;
                if (!existing && shelfToAdd.id && shelfToAdd.name && shelfToAdd.ownerId) {
                    state.mockShelves.push(shelfToAdd);
                }
            },
        },
        updateShelf: (state, action: PayloadAction<Pick<Shelf, "id" | "name">>) => {
            const shelf = state.mockShelves.find((entry) => entry.id === action.payload.id);
            if (shelf) shelf.name = action.payload.name;
        },
        removeShelf: (state, action: PayloadAction<ShelfIdBrand>) => {
            const shelfIdToRemove = action.payload;
            state.mockShelves = state.mockShelves.filter((shelf) => shelf.id !== shelfIdToRemove);
        },
    },
});

export const { addShelf, updateShelf, removeShelf } = shelfsSlice.actions;
export default shelfsSlice.reducer;

export const createShelf = (shelf: Omit<Shelf, "id">): AppThunk => (dispatch) => {
    dispatch(addShelf(shelf));
};

export const renameShelf = (shelf: Pick<Shelf, "id" | "name">): AppThunk => (dispatch) => {
    dispatch(updateShelf(shelf));
};

export const deleteShelf = (shelfId: ShelfIdBrand): AppThunk => (dispatch) => {
    dispatch(removeShelf(shelfId));
};

//selectors
export const selectUserIdOfShelf = (state: RootState, shelfId: ShelfIdBrand) => {
    const shelf = state.shelfs.mockShelves.find((entry) => entry.id === shelfId);
    return shelf ? shelf.ownerId : null;
}

export const selectShelfById = (
    state: RootState,
    shelfId: ShelfIdBrand
): Shelf | undefined =>
    state.shelfs.mockShelves.find(
        (entry) => entry.id === shelfId
    );

export const selectAllShelves = createSelector(
    [(state: RootState) => state.shelfs.mockShelves],
    (shelves) => shelves
);

export const selectShelvesByUserId = createSelector(
    [
        (state: RootState) => state.shelfs.mockShelves,
        (_state: RootState, userId: UserIdBrand) => userId,
    ],
    (shelves: Shelf[], userId: UserIdBrand) =>
        shelves.filter((shelf) => shelf.ownerId === userId),
);

export const selectShelfNameById = createSelector(
    [
        (state: RootState) => state.shelfs.mockShelves,
        (_state: RootState, shelfId: ShelfIdBrand) => shelfId,
    ],
    (shelves: Shelf[], shelfId: ShelfIdBrand) => {
        const shelf = shelves.find((s) => s.id === shelfId);
        return shelf ? shelf.name : null;
    }
);
