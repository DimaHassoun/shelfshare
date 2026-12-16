import { configureStore } from "@reduxjs/toolkit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../api/authApi.ts";
import { ApiError } from "../api/http.ts";
import type { MyUserDto } from "../api/dto.ts";
import authReducer, { cancelDeletion, requestDeletion, loginUser, logoutUser, checkSession } from "../Store/sliceAuth.ts";

// Replace HTTP-backed auth methods so each test controls its own response.
vi.mock("../api/authApi.ts");

/** Builds a default active user, with overrides for specific account states. */
function makeUser(overrides: Partial<MyUserDto> = {}): MyUserDto {
  return {
    id: "u1",
    username: "marta",
    firstName: "Marta",
    lastName: "Levi",
    bio: null,
    openLibrary: true,
    preferredHandoff: "NO_PREFERENCE",
    instagramHandle: null,
    sharesInstagram: false,
    featuredAddressId: null,
    accountStatus: "ACTIVE",
    deletionRequestedAt: null,
    ...overrides,
  };
}

/** Creates an isolated Redux store initialized with the supplied signed-in user. */
function makeStore(user: MyUserDto) {
  return configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: { status: "authenticated" as const, user } },
  });
}

/** Covers account-deletion request, cancellation, login, and logout state transitions. */
describe("account deletion thunks", () => {
  // Keep mock behavior independent between test cases.
  beforeEach(() => {
    vi.resetAllMocks();
  });

  // A successful API response alone must not change the local account state in this scenario.
  it("does not update the client user state after requesting deletion", async () => {
    const pending = makeUser({
      accountStatus: "PENDING_DELETION",
      deletionRequestedAt: "2026-12-07T10:00:00Z",
    });

    vi.mocked(authApi.requestAccountDeletion).mockResolvedValue(pending);
    const activeUser = makeUser();
    const store = makeStore(activeUser);

    await store.dispatch(requestDeletion("secret password"));

    expect(authApi.requestAccountDeletion).toHaveBeenCalledWith("secret password");
    expect(store.getState().auth.user).toEqual(activeUser);
    expect(store.getState().auth.status).toBe("authenticated");
  });

  // A wrong password should be surfaced as an API error without ending the active session.
  it("rejects with WRONG_PASSWORD and changes nothing (no logout)", async () => {
    vi.mocked(authApi.requestAccountDeletion)
      .mockRejectedValue(new ApiError("forbidden", 403, undefined, undefined, "WRONG_PASSWORD"));
    const store = makeStore(makeUser());

    await expect(store.dispatch(requestDeletion("bad")).unwrap())
      .rejects.toMatchObject({ kind: "forbidden", code: "WRONG_PASSWORD" });

    expect(store.getState().auth.user?.accountStatus).toBe("ACTIVE");
    expect(store.getState().auth.status).toBe("authenticated");
  });

  // Rate-limit errors should retain both retry timing and the user-facing message.
  it("rejects with a rateLimited error that carries the wait time", async () => {
    vi.mocked(authApi.requestAccountDeletion)
      .mockRejectedValue(new ApiError("rateLimited", 429, 120, undefined, "RATE_LIMITED"));
    const store = makeStore(makeUser());

    await expect(store.dispatch(requestDeletion("any")).unwrap()).rejects.toMatchObject({
      kind: "rateLimited",
      retryAfterSeconds: 120,
      message: "Too many attempts. Try again in 2 minutes.",
    });
  });

  // Logging in with a pending-deletion account preserves that state without forcing logout.
  it("sets pendingDeletion after login without redirecting or logging out", async () => {
    const pendingUser = makeUser({
      accountStatus: "PENDING_DELETION",
      deletionRequestedAt: "2026-12-07T10:00:00Z",
    });

    vi.mocked(authApi.loginRequest).mockResolvedValue(pendingUser);

    const store = makeStore(makeUser());

    await store.dispatch(
      loginUser({ email: "marta@example.com", password: "secret" }),
    );

    expect(store.getState().auth.status).toBe("pendingDeletion");
    expect(store.getState().auth.user?.accountStatus).toBe("PENDING_DELETION");
    expect(authApi.loginRequest).toHaveBeenCalledWith({
      email: "marta@example.com",
      password: "secret",
    });
    expect(authApi.logoutRequest).not.toHaveBeenCalled();
  });

  // Cancellation also returns the overall auth status to authenticated.
  it("restores the active account after a cancel", async () => {
    vi.mocked(authApi.cancelAccountDeletion).mockResolvedValue(makeUser());
    const store = makeStore(makeUser({
      accountStatus: "PENDING_DELETION",
      deletionRequestedAt: "2026-12-07T10:00:00Z",
    }));

    await store.dispatch(cancelDeletion());

    expect(store.getState().auth.user?.accountStatus).toBe("ACTIVE");
    expect(store.getState().auth.user?.deletionRequestedAt).toBeNull();
    expect(store.getState().auth.status).toBe("authenticated");
  });

  // Logging out clears the local user and marks the session anonymous.
  it("ends the session when the user keeps deletion scheduled", async () => {
    const store = makeStore(makeUser({
      accountStatus: "PENDING_DELETION",
      deletionRequestedAt: "2026-12-07T10:00:00Z",
    }));

    vi.mocked(authApi.logoutRequest).mockResolvedValue(undefined);

    await store.dispatch(logoutUser());

    expect(authApi.logoutRequest).toHaveBeenCalledOnce();
    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().auth.status).toBe("anonymous");
  });

  it("a network failure during the session check is 'unavailable', not 'anonymous'", async () => {
    vi.mocked(authApi.fetchMe).mockRejectedValue(new ApiError("network", 0));
    const store = configureStore({ reducer: { auth: authReducer } });

    await store.dispatch(checkSession());

    expect(store.getState().auth.status).toBe("unavailable");
  });

  it("a 401 during the session check is 'anonymous'", async () => {
    vi.mocked(authApi.fetchMe).mockRejectedValue(new ApiError("unauthorized", 401));
    const store = configureStore({ reducer: { auth: authReducer } });

    await store.dispatch(checkSession());

    expect(store.getState().auth.status).toBe("anonymous");
  });
});