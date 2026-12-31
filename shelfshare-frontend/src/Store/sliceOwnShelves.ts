import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { deleteShelfById, fetchOwnShelves, postShelf, putShelfName } from "../api/shelvesApi.ts";
import { ApiError, toUiError, type UiError } from "../api/http.ts";
import type { ShelfSummary } from "../types/shelfSummary.ts";
import type { RootState } from "./store.ts";
import type { Shelf } from "../types/shelf.ts";

type State = {
  items: ShelfSummary[];
  /** "loading" is used for the first load only; later refetches use `refreshing`. */
  status: "idle" | "loading" | "succeeded" | "failed";
  /** True while a refetch runs and the old items stay visible. */
  refreshing: boolean;
  error: UiError | null;
  pending: { create: boolean; update: boolean; delete: boolean };
  mutationError: UiError | null;
  /** Only the response of the latest load may change the state. */
  requestId: string | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };

const initialState: State = {
  items: [],
  status: "idle",
  refreshing: false,
  error: null,
  pending: { create: false, update: false, delete: false },
  mutationError: null,
  requestId: null,
};

export const loadOwnShelves = createAsyncThunk<ShelfSummary[], void, { state: RootState; rejectValue: UiError }>(
  "ownShelves/load",
  async (_, { signal, rejectWithValue }) => {
    try {
      return await fetchOwnShelves(signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
  {
    // Only the first load is shared between callers. A refresh after a change must always run.
    condition: (_, { getState }) => getState().ownShelves.status !== "loading",
  },
);

export const deleteOwnShelf = createAsyncThunk<
  void,
  { id: string },
  { state: RootState; rejectValue: UiError }
>(
  "ownShelves/delete",
  async ({ id }, { dispatch, rejectWithValue }) => {
    try {
      await deleteShelfById(id);
    } catch (error) {
      // A 404 means the shelf is already gone, so the goal is reached: just refresh the list.
      if (!(error instanceof ApiError && error.kind === "notFound")) {
        return rejectWithValue(toUiError(error));
      }
    }
    dispatch(loadOwnShelves());
  },
);

export const updateOwnShelf = createAsyncThunk<Shelf, { id: string; name: string },
  { state: RootState; rejectValue: UiError }
>(
  "ownShelves/update",
  async ({ id, name }, { dispatch, rejectWithValue }) => {
    try {
      const updatedShelf = await putShelfName(id, name);
      dispatch(loadOwnShelves());
      return updatedShelf;
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

export const createOwnShelf = createAsyncThunk<
  Shelf,
  { name: string },
  { state: RootState; rejectValue: UiError }
>(
  "ownShelves/create",
  async ({ name }, { dispatch, rejectWithValue }) => {
    try {
      const newShelf = await postShelf(name);
      dispatch(loadOwnShelves());
      return newShelf;
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

const slice = createSlice({
  name: "ownShelves",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadOwnShelves.pending, (s, a) => {
        s.requestId = a.meta.requestId;
        // Keep the old items on screen when the list was already loaded once.
        if (s.status === "succeeded") s.refreshing = true;
        else s.status = "loading";
        s.error = null;
      })
      .addCase(loadOwnShelves.fulfilled, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        s.status = "succeeded";
        s.refreshing = false;
        s.items = a.payload;
      })
      .addCase(loadOwnShelves.rejected, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        s.error = a.payload ?? SERVER_ERROR;
        if (s.refreshing) s.refreshing = false; // keep showing the old items
        else s.status = "failed";
      })
      .addCase(deleteOwnShelf.pending, (s) => { s.pending.delete = true; s.mutationError = null; })
      .addCase(deleteOwnShelf.fulfilled, (s) => { s.pending.delete = false; })
      .addCase(deleteOwnShelf.rejected, (s, a) => { s.pending.delete = false; s.mutationError = a.payload ?? SERVER_ERROR; })
      .addCase(updateOwnShelf.pending, (s) => { s.pending.update = true; s.mutationError = null; })
      .addCase(updateOwnShelf.fulfilled, (s) => { s.pending.update = false; })
      .addCase(updateOwnShelf.rejected, (s, a) => { s.pending.update = false; s.mutationError = a.payload ?? SERVER_ERROR; })
      .addCase(createOwnShelf.pending, (s) => { s.pending.create = true; s.mutationError = null; })
      .addCase(createOwnShelf.fulfilled, (s) => { s.pending.create = false; })
      .addCase(createOwnShelf.rejected, (s, a) => { s.pending.create = false; s.mutationError = a.payload ?? SERVER_ERROR; });
  },
});

export default slice.reducer;
export const selectOwnShelves = (state: RootState) => state.ownShelves;