import { beforeEach, describe, expect, it, vi } from "vitest";
import * as http from "../api/http.ts";
import { changePasswordRequest, forgotPasswordRequest, resetPasswordRequest } from "../api/authApi.ts";

// Keep the real http.ts (error mapping and so on), replace only request().
vi.mock("../api/http.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/http.ts")>()),
  request: vi.fn(),
}));

describe("password endpoints", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(http.request).mockResolvedValue(undefined);
  });

  it("changePasswordRequest sends PUT /api/users/me/password with the body", async () => {
    const body = { currentPassword: "old purple hamster 12", newPassword: "new orange walrus 345" };

    await changePasswordRequest(body);

    expect(http.request).toHaveBeenCalledWith("/api/users/me/password", { method: "PUT", body });
  });

  it("forgotPasswordRequest sends POST /api/auth/forgot-password with the email", async () => {
    await forgotPasswordRequest({ email: "marta@example.com" });

    expect(http.request).toHaveBeenCalledWith("/api/auth/forgot-password", {
      method: "POST",
      body: { email: "marta@example.com" },
    });
  });

  it("resetPasswordRequest sends POST /api/auth/reset-password with the token and the new password", async () => {
    const body = { token: "t".repeat(43), newPassword: "new orange walrus 345" };

    await resetPasswordRequest(body);

    expect(http.request).toHaveBeenCalledWith("/api/auth/reset-password", { method: "POST", body });
  });
});