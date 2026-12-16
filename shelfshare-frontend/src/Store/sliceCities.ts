import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { CityDto } from "../api/dto.ts";
import { toUiError, type UiError } from "../api/http.ts";
import { fetchCities } from "../api/cityApi.ts";
import type { RootState } from "./store.ts";

type State = {
  items: CityDto[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error: UiError | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };
const initialState: State = { items: [], status: "idle", error: null };

/** Reference data: loaded once; a failed load can be retried. */
export const loadCities = createAsyncThunk<CityDto[], void, { state: RootState; rejectValue: UiError }>(
  "cities/load",
  async (_, { signal, rejectWithValue }) => {
    try {
      return await fetchCities(signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
  {
    condition: (_, { getState }) => {
      const { status } = getState().cities;
      return status === "idle" || status === "failed";
    },
  },
);

const slice = createSlice({
  name: "cities",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadCities.pending, (s) => { s.status = "loading"; s.error = null; })
      .addCase(loadCities.fulfilled, (s, a) => { s.status = "succeeded"; s.items = a.payload; })
      .addCase(loadCities.rejected, (s, a) => { s.status = "failed"; s.error = a.payload ?? SERVER_ERROR; });
  },
});

export default slice.reducer;
export const selectCities = (state: RootState) => state.cities;