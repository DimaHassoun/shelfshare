import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { toUiError, type UiError } from "../api/http.ts";
import { fetchPublicUser } from "../api/publicUserApi.ts";
import { fetchShelvesOfUser } from "../api/shelvesApi.ts";
import type { PublicUserDto } from "../api/dto.ts";
import type { ShelfSummary } from "../types/shelfSummary.ts";
import type { RootState } from "./store.ts";

type Status = "idle" | "loading" | "succeeded" | "failed";

type State = {
  /** The library the data belongs to. Set when loading STARTS. */
  username: string | null;
  requestId: string | null;
  status: Status;
  profile: PublicUserDto | null;
  shelves: ShelfSummary[];
  error: UiError | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };
const initialState: State = { username: null, requestId: null, status: "idle", profile: null, shelves: [], error: null };

/** Loads the public profile and the shelves of another user. 404 means missing, closed or pending deletion. */
export const loadVisitedLibrary = createAsyncThunk<
  { profile: PublicUserDto; shelves: ShelfSummary[] },
  { username: string },
  { rejectValue: UiError }
>("visitedLibrary/load", async ({ username }, { signal, rejectWithValue }) => {
  try {
    const [profile, shelves] = await Promise.all([
      fetchPublicUser(username, signal),
      fetchShelvesOfUser(username, signal),
    ]);
    return { profile, shelves };
  } catch (error) {
    return rejectWithValue(toUiError(error));
  }
});

const slice = createSlice({
  name: "visitedLibrary",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadVisitedLibrary.pending, (s, a) => {
        if (s.username !== a.meta.arg.username) { s.profile = null; s.shelves = []; } // never show the previous library
        s.username = a.meta.arg.username;
        s.requestId = a.meta.requestId;
        s.status = "loading";
        s.error = null;
      })
      .addCase(loadVisitedLibrary.fulfilled, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        s.status = "succeeded";
        s.profile = a.payload.profile;
        s.shelves = a.payload.shelves;
      })
      .addCase(loadVisitedLibrary.rejected, (s, a) => {
        if (a.meta.requestId !== s.requestId) return;
        if (a.meta.aborted) { s.status = "idle"; return; }
        s.status = "failed";
        s.profile = null;
        s.shelves = [];
        s.error = a.payload ?? SERVER_ERROR;
      });
  },
});

export default slice.reducer;

const EMPTY: ShelfSummary[] = [];
export const selectVisitedProfile = (state: RootState, username: string) =>
  state.visitedLibrary.username === username ? state.visitedLibrary.profile : null;
export const selectVisitedShelves = (state: RootState, username: string) =>
  state.visitedLibrary.username === username ? state.visitedLibrary.shelves : EMPTY;
export const selectVisitedStatus = (state: RootState, username: string): Status =>
  state.visitedLibrary.username === username ? state.visitedLibrary.status : "idle";
export const selectVisitedError = (state: RootState, username: string) =>
  state.visitedLibrary.username === username ? state.visitedLibrary.error : null;