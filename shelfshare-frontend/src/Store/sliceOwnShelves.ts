import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchOwnShelves } from "../api/shelvesApi.ts";
import { toUiError, type UiError } from "../api/http.ts";
import type { ShelfSummary } from "../types/shelfSummary.ts";
import type { RootState } from "./store.ts";

type State = { items: ShelfSummary[]; status: "idle" | "loading" | "succeeded" | "failed"; error: UiError | null };
const initialState: State = { items: [], status: "idle", error: null };

export const loadOwnShelves = createAsyncThunk<ShelfSummary[], void, { state: RootState; rejectValue: UiError }>(
  "ownShelves/load",
  async (_, { signal, rejectWithValue }) => {
    try {
      return await fetchOwnShelves(signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
  { condition: (_, { getState }) => getState().ownShelves.status !== "loading" },
);

const slice = createSlice({
  name: "ownShelves",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadOwnShelves.pending, (s) => { s.status = "loading"; s.error = null; })
      .addCase(loadOwnShelves.fulfilled, (s, a) => { s.status = "succeeded"; s.items = a.payload; })
      .addCase(loadOwnShelves.rejected, (s, a) => {
        s.status = "failed";
        s.error = a.payload ?? { kind: "server", message: "Something went wrong on our side." };
      });
  },
});

export default slice.reducer;
export const selectOwnShelves = (state: RootState) => state.ownShelves;