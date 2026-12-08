import { createAction, createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  cancelAccountDeletion, fetchMe, loginRequest, logoutRequest, requestAccountDeletion, signupRequest,
} from "../api/authApi.ts";
import { toUiError, type UiError } from "../api/http.ts";
import type { LoginRequestDto, MyUserDto, SignupRequestDto } from "../api/dto.ts";
import type { RootState } from "./store.ts";

/** Authentication lifecycle states exposed to the rest of the application. */
export type AuthStatus = "checking" | "authenticated" | "pendingDeletion" | "anonymous" | "unavailable";

/** Authentication data stored in Redux for the current browser session. */
type State = { status: AuthStatus; user: MyUserDto | null };

/** Begin by checking whether the browser already has a valid session. */
const initialState: State = { status: "checking", user: null };

/** Dispatched when the session ends (logout or a 401). The root reducer wipes the whole store on it. */
export const sessionEnded = createAction("auth/sessionEnded");

/**
 * Checks whether the browser has a valid session.
 * Resolves to null when the session is unauthorized; other API errors are rejected for the caller.
 */
export const checkSession = createAsyncThunk<MyUserDto | null, void, { rejectValue: UiError }>(
  "auth/check",
  async (_, { signal, rejectWithValue }) => {
    try {
      return await fetchMe(signal);
    } catch (error) {
      const uiError = toUiError(error);
      if (uiError.kind === "unauthorized") return null;
      return rejectWithValue(uiError);
    }
  },
);

/** Authenticates with the supplied credentials and returns the signed-in user. */
export const loginUser = createAsyncThunk<MyUserDto, LoginRequestDto, { rejectValue: UiError }>(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      return await loginRequest(credentials);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

/** Creates an account, then logs in with the same credentials and returns the signed-in user. */
export const signupUser = createAsyncThunk<MyUserDto, SignupRequestDto, { rejectValue: UiError }>(
  "auth/signup",
  async (details, { rejectWithValue }) => {
    try {
      await signupRequest(details);
      return await loginRequest({ email: details.email, password: details.password });
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

/**
 * Logs out remotely, then ends the local session regardless of whether the server request succeeds.
 * A failed server request is ignored because the user is leaving the session either way.
 */
export const logoutUser = createAsyncThunk<void, void>(
  "auth/logout",
  async (_, { dispatch }) => {
    try {
      await logoutRequest();
    } catch {
      // Nothing to show: the user is leaving anyway.
    }
    dispatch(sessionEnded());
  },
);

/** Requests account deletion; the server verifies the password and starts the 15-day grace period. */
export const requestDeletion = createAsyncThunk<MyUserDto, string, { rejectValue: UiError }>(
  "auth/requestDeletion",
  async (password, { rejectWithValue }) => {
    try {
      return await requestAccountDeletion(password);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

/** Cancels a pending deletion and returns the updated user with an active account. */
export const cancelDeletion = createAsyncThunk<MyUserDto, void, { rejectValue: UiError }>(
  "auth/cancelDeletion",
  async (_, { rejectWithValue }) => {
    try {
      return await cancelAccountDeletion();
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

/** Maps the server's account status to the client-side authentication status. */
function getAuthStatus(user: MyUserDto | null): AuthStatus {
  if (!user) return "anonymous";

  return user.accountStatus === "PENDING_DELETION"
    ? "pendingDeletion"
    : "authenticated";
}

/** Keeps the current user and authentication status in sync with completed auth requests. */
const slice = createSlice({
  name: "auth",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // A successful session check restores the user and derives the corresponding auth status.
      .addCase(checkSession.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = getAuthStatus(a.payload);
      })
      // A retry from the "unavailable" screen shows the loading state again.
      .addCase(checkSession.pending, (s) => {
        if (s.status === "unavailable") s.status = "checking";
      })
      // The server could not answer (network, 500): we do NOT know that the user is logged out.
      .addCase(checkSession.rejected, (s) => {
        s.user = null;
        s.status = "unavailable";
      })
      // Successful login and signup both establish the returned user as the current session.
      .addCase(loginUser.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = getAuthStatus(a.payload);
      })
      .addCase(signupUser.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = getAuthStatus(a.payload);
      })
      // Clear local auth data when logout or another session-ending event is dispatched.
      .addCase(sessionEnded, (s) => {
        s.user = null;
        s.status = "anonymous";
      })
      // Store the restored user and derive the active authentication status after cancellation.
      .addCase(cancelDeletion.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = getAuthStatus(a.payload);
      });
  },
});

export default slice.reducer;

/** Selects the current authentication lifecycle state from the Redux store. */
export const selectAuthStatus = (state: RootState) => state.auth.status;

/** Selects the signed-in user, or null when no user is authenticated. */
export const selectAuthUser = (state: RootState) => state.auth.user;