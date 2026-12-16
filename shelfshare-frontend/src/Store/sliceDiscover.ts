import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { toUiError, type UiError } from "../api/http.ts";
import { fetchDiscoverPage, type DiscoverQuery } from "../api/discoverApi.ts";
import type { PageDto, UserCardDto } from "../api/dto.ts";
import type { RootState } from "./store.ts";

type State = {
  status: "idle" | "loading" | "succeeded" | "failed";
  /** Only the response of the latest request may change the state. */
  requestId: string | null;
  items: UserCardDto[];
  total: number;
  totalPages: number;
  error: UiError | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };
const initialState: State = { status: "idle", requestId: null, items: [], total: 0, totalPages: 0, error: null };

export const loadDiscover = createAsyncThunk<PageDto<UserCardDto>, DiscoverQuery, { rejectValue: UiError }>(
  "discover/load",
  async (query, { signal, rejectWithValue }) => {
    try {
      return await fetchDiscoverPage(query, signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

const slice = createSlice({
  name: "discover",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadDiscover.pending, (s, a) => {
        s.requestId = a.meta.requestId;
        if (s.status !== "succeeded") s.status = "loading"; // a refresh keeps the old cards on screen
        s.error = null;
      })
      .addCase(loadDiscover.fulfilled, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        s.status = "succeeded";
        s.items = a.payload.items;
        s.total = a.payload.total;
        s.totalPages = a.payload.totalPages;
      })
      .addCase(loadDiscover.rejected, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        if (a.meta.aborted) { s.status = s.items.length ? "succeeded" : "idle"; return; }
        s.error = a.payload ?? SERVER_ERROR;
        s.status = s.items.length ? "succeeded" : "failed";
      });
  },
});

export default slice.reducer;
export const selectDiscover = (state: RootState) => state.discover;