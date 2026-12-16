import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { CityDto, LocationRequestDto } from "../api/dto.ts";
import { ApiError, toUiError, type UiError } from "../api/http.ts";
import {
  deleteLocationById, deletePublicLocation, fetchLocations, postLocation, putPublicLocation, toLocationRequest,
} from "../api/locationApi.ts";
import type { Location } from "../types/location.ts";
import type { RootState } from "./store.ts";
import { refreshMe } from "./sliceAuth.ts";

type State = {
  items: Location[];
  /** "loading" is the first load only; later reloads keep the list on screen. */
  status: "idle" | "loading" | "succeeded" | "failed";
  error: UiError | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };
const initialState: State = { items: [], status: "idle", error: null };

type Config = { state: RootState; rejectValue: UiError };
const isNotFound = (error: unknown) => error instanceof ApiError && error.kind === "notFound";

export const loadLocations = createAsyncThunk<Location[], void, Config>(
  "locations/load",
  async (_, { signal, rejectWithValue }) => {
    try {
      return await fetchLocations(signal);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
  { condition: (_, { getState }) => getState().locations.status !== "loading" },
);

export const createLocation = createAsyncThunk<Location, LocationRequestDto, Config>(
  "locations/create",
  async (body, { dispatch, rejectWithValue }) => {
    try {
      const created = await postLocation(body);
      void dispatch(loadLocations());
      return created;
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

/** The server clears the public pointer itself when the deleted location was the public one. */
export const deleteLocation = createAsyncThunk<void, { id: string }, Config>(
  "locations/delete",
  async ({ id }, { dispatch, rejectWithValue }) => {
    try {
      await deleteLocationById(id);
    } catch (error) {
      if (!isNotFound(error)) return rejectWithValue(toUiError(error));
    }
    void dispatch(loadLocations());
    void dispatch(refreshMe());
  },
);

export const setPublicLocation = createAsyncThunk<void, { id: string }, Config>(
  "locations/setPublic",
  async ({ id }, { dispatch, rejectWithValue }) => {
    try {
      await putPublicLocation(id);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
    void dispatch(refreshMe());
  },
);

export const clearPublicLocation = createAsyncThunk<void, void, Config>(
  "locations/clearPublic",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      await deletePublicLocation();
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
    void dispatch(refreshMe());
  },
);

/**
 * The server has no update endpoint, so an edit is delete + create. Because the limit is 2, the old
 * one must go first. If the create then fails, the old location is recreated (and made public again
 * if it was) so a failed edit does not lose the user's data.
 */
export const editLocation = createAsyncThunk<Location, { id: string; request: LocationRequestDto }, Config>(
  "locations/edit",
  async ({ id, request }, { dispatch, getState, rejectWithValue }) => {
    const old = getState().locations.items.find((l) => l.id === id);
    const wasPublic = getState().auth.user?.featuredAddressId === id;

    try {
      await deleteLocationById(id);
    } catch (error) {
      if (!isNotFound(error)) return rejectWithValue(toUiError(error));
    }

    let created: Location;
    try {
      created = await postLocation(request);
    } catch (error) {
      if (old) {
        try {
          const restored = await postLocation(toLocationRequest(old));
          if (wasPublic) await putPublicLocation(restored.id);
        } catch { /* nothing more can be done; the reload below shows the real state */ }
      }
      void dispatch(loadLocations());
      void dispatch(refreshMe());
      return rejectWithValue(toUiError(error));
    }

    if (wasPublic) {
      try { await putPublicLocation(created.id); } catch { /* the reload below shows the real state */ }
    }
    void dispatch(loadLocations());
    void dispatch(refreshMe());
    return created;
  },
);

const slice = createSlice({
  name: "locations",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadLocations.pending, (s) => {
        if (s.status !== "succeeded") s.status = "loading";
        s.error = null;
      })
      .addCase(loadLocations.fulfilled, (s, a) => { s.status = "succeeded"; s.items = a.payload; })
      .addCase(loadLocations.rejected, (s, a) => {
        if (a.meta.aborted) { s.status = s.items.length ? "succeeded" : "idle"; return; }
        s.error = a.payload ?? SERVER_ERROR;
        s.status = s.items.length ? "succeeded" : "failed";
      });
  },
});

export default slice.reducer;
export const selectLocations = (state: RootState) => state.locations;

export function formatCity(city: CityDto): string {
  return `${city.nameEn} · ${city.nameHe}`;
}

/** Owner-only text, for example "Hanassi 10, apt 2, Haifa · חיפה". The street is optional. */
export function formatAddress(location: Location): string {
  const street = [location.street, location.houseNum].filter(Boolean).join(" ");
  return [street, location.apartmentNum ? `apt ${location.apartmentNum}` : "", formatCity(location.city)]
    .filter(Boolean)
    .join(", ");
}