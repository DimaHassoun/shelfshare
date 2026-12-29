import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchConfig } from "../api/configApi.ts";
import type { AppConfigDto } from "../api/dto.ts";
import type { RootState } from "./store.ts";

type State = {
  status: "idle" | "loading" | "succeeded" | "failed";
  demoMode: boolean;
  /** null until the server answered: the UI never guesses the period. */
  deletionGraceHours: number | null;
};

const initialState: State = { status: "idle", demoMode: false, deletionGraceHours: null };

export const loadConfig = createAsyncThunk<AppConfigDto, void, { state: RootState }>(
  "config/load",
  (_, { signal }) => fetchConfig(signal),
  { condition: (_, { getState }) => getState().config.status === "idle" },
);

const slice = createSlice({
  name: "config",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadConfig.pending, (s) => { s.status = "loading"; })
      .addCase(loadConfig.fulfilled, (s, a) => {
        s.status = "succeeded";
        s.demoMode = a.payload.demoMode;
        s.deletionGraceHours = a.payload.deletionGraceHours;
      })
      .addCase(loadConfig.rejected, (s) => { s.status = "failed"; });
  },
});

export default slice.reducer;
export const selectConfig = (state: RootState) => state.config;