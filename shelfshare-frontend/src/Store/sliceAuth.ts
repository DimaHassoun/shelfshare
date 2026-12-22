import { createAction, createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  cancelAccountDeletion, fetchMe, loginRequest, logoutRequest, requestAccountDeletion, signupRequest, changePasswordRequest
} from "../api/authApi.ts";
import { toUiError, type UiError } from "../api/http.ts";
import type { LoginRequestDto, MyUserDto, SignupRequestDto, ChangePasswordRequestDto } from "../api/dto.ts";
import type { RootState } from "./store.ts";
import { updateUserFullName } from "./sliceUsersProfile.ts";
import { notifyToast } from "../utils/toastEvents.ts";
import { updateUserPrivacy } from "./sliceUsersPrivacy.ts";

/** Authentication lifecycle states exposed to the rest of the application. */
export type AuthStatus = "checking" | "authenticated" | "pendingDeletion" | "anonymous" | "unavailable";

/** Authentication data stored in Redux for the current browser session. */
type State = { status: AuthStatus; user: MyUserDto | null };

/** Begin by checking whether the browser already has a valid session. */
const initialState: State = { status: "checking", user: null };

/** Dispatched when the session ends (logout or a 401). The root reducer wipes the whole store on it. */
export const sessionEnded = createAction("auth/sessionEnded");

/**
 * Rejection of signupUser. accountCreated is true when the account WAS created on the server
 * but the automatic login that follows failed, so the user must go to the login page, not retry signup.
 */
export type SignupRejection = UiError & { accountCreated?: boolean };

/** True when a rejected signupUser says the account exists although the login step failed. */
export function isAccountCreated(error: unknown): boolean {
  return typeof error === "object" && error !== null
    && "accountCreated" in error && (error as SignupRejection).accountCreated === true;
}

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

/**
 * Creates an account, then logs in with the same credentials and returns the signed-in user.
 * If only the login step fails, the rejection is marked accountCreated so the form can send
 * the user to /login instead of letting them retry a signup that would now say "username taken".
 */
export const signupUser = createAsyncThunk<MyUserDto, SignupRequestDto, { rejectValue: SignupRejection }>(
  "auth/signup",
  async (details, { rejectWithValue }) => {
    try {
      await signupRequest(details);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
    try {
      return await loginRequest({ email: details.email, password: details.password });
    } catch (error) {
      return rejectWithValue({ ...toUiError(error), accountCreated: true });
    }
  },
);

/**
 * Logs out remotely, then ends the local session regardless of whether the server request succeeds.
 * If the server could not be told (the cookie may still be valid), the user is warned.
 * A 401 means the session was already gone, so there is nothing to warn about.
 */
export const logoutUser = createAsyncThunk<void, void>(
  "auth/logout",
  async (_, { dispatch }) => {
    try {
      await logoutRequest();
    } catch (error) {
      if (toUiError(error).kind !== "unauthorized") {
        notifyToast(
          "You were signed out here, but we could not reach the server to end your session. Please log out again when you are back online.",
          "error",
        );
      }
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

/** Changes the password. The server ends every session of the account, so the caller must log out locally afterwards. */
export const changePassword = createAsyncThunk<void, ChangePasswordRequestDto, { rejectValue: UiError }>(
  "auth/changePassword",
  async (body, { rejectWithValue }) => {
    try {
      await changePasswordRequest(body);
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

/** Re-reads the owner view (for example after the public location changed). A failure keeps the old user. */
export const refreshMe = createAsyncThunk<MyUserDto | null, void>(
  "auth/refreshMe",
  async () => {
    try {
      return await fetchMe();
    } catch {
      return null;
    }
  },
);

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
      // The server could not answer (network, 500): we do NOT know that the user is logged out.
      // There is deliberately no "pending" case: a retry from the "unavailable" screen keeps that
      // screen mounted (it shows its own spinner) instead of flashing the "checking" state.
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
      })
      .addCase(updateUserFullName.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = getAuthStatus(a.payload);
      })
      .addCase(updateUserPrivacy.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = getAuthStatus(a.payload);
      })
      .addCase(refreshMe.fulfilled, (s, a) => {
        if (!a.payload) return;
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