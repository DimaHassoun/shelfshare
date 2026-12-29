import { configureStore } from "@reduxjs/toolkit";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MyUserDto } from "../api/dto.ts";
import authReducer, { type AuthStatus } from "../Store/sliceAuth.ts";
import * as authApi from "../api/authApi.ts";
import PendingDeletionDialog from "../components/PendingDeletionDialog/PendingDeletionDialog.tsx";
import configReducer from "../Store/sliceConfig.ts";

vi.mock("../api/authApi.ts");

const DAY_MS = 24 * 60 * 60 * 1000;

afterEach(cleanup);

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
    accountStatus: "ACTIVE",
    deletionRequestedAt: null,
    featuredAddressId: null,
    ...overrides,
  };
}

function renderDialog(user: MyUserDto | null) {
  const status: AuthStatus = !user
    ? "anonymous"
    : user.accountStatus === "PENDING_DELETION" ? "pendingDeletion" : "authenticated";
  const store = configureStore({
    reducer: { auth: authReducer, config: configReducer },
    preloadedState: {
      auth: { status, user },
      config: { status: "succeeded" as const, demoMode: false, deletionGraceHours: 360 },
    },
  });
  render(<Provider store={store}><PendingDeletionDialog /></Provider>);
  return store; // the tests below read the state from it
}

const pending = () => makeUser({
  accountStatus: "PENDING_DELETION",
  deletionRequestedAt: new Date(Date.now() - DAY_MS).toISOString(),
});

it("Cancel deletion restores the account", async () => {
  vi.mocked(authApi.cancelAccountDeletion).mockResolvedValue(makeUser());
  const store = renderDialog(pending());

  fireEvent.click(screen.getByRole("button", { name: "Cancel deletion" }));

  await waitFor(() => expect(store.getState().auth.status).toBe("authenticated"));
});

it("Keep deletion scheduled logs out on the server too", async () => {
  vi.mocked(authApi.logoutRequest).mockResolvedValue(undefined);
  const store = renderDialog(pending());

  fireEvent.click(screen.getByRole("button", { name: "Keep deletion scheduled" }));

  await waitFor(() => expect(store.getState().auth.status).toBe("anonymous"));
  expect(authApi.logoutRequest).toHaveBeenCalledOnce();
});


describe("PendingDeletionDialog", () => {
  it("shows the dialog and both choices while the grace period runs", () => {
    renderDialog(makeUser({
      accountStatus: "PENDING_DELETION",
      deletionRequestedAt: new Date(Date.now() - DAY_MS).toISOString(),
    }));

    expect(screen.getByRole("heading", {
      name: "Account deletion is pending",
    })).toBeTruthy();

    expect(screen.getByRole("button", {
      name: "Cancel deletion",
    })).toBeTruthy();

    expect(screen.getByRole("button", {
      name: "Keep deletion scheduled",
    })).toBeTruthy();
  });

  it("shows only OK when the grace period is over", () => {
    renderDialog(makeUser({
      accountStatus: "PENDING_DELETION",
      deletionRequestedAt: new Date(Date.now() - 30 * DAY_MS).toISOString(),
    }));

    expect(screen.getByText(/can no longer be restored/i)).toBeTruthy();

    expect(screen.getByRole("button", {
      name: "OK",
    })).toBeTruthy();

    expect(screen.queryByRole("button", {
      name: "Cancel deletion",
    })).toBeNull();

    expect(screen.queryByRole("button", {
      name: "Keep deletion scheduled",
    })).toBeNull();
  });

  it("renders nothing for an active account", () => {
    renderDialog(makeUser());

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("renders nothing without a user", () => {
    renderDialog(null);

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
