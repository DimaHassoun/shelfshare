import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, getFieldErrorMessages, request, setConnectionHandler, setPendingDeletionHandler, setUnauthorizedHandler, toBookListSearchParams, toUiError } from "../api/http.ts";

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

/** Runs a request that must fail and returns the thrown error. */
async function failure(path: string, options?: Parameters<typeof request>[1]): Promise<unknown> {
  try {
    await request(path, options);
  } catch (error) {
    return error;
  }
  throw new Error("The request was expected to fail");
}

describe("http request errors", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    // Node has no document: only the CSRF cookie is read from it.
    vi.stubGlobal("document", { cookie: "XSRF-TOKEN=test-token" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setUnauthorizedHandler(null);
  });

  it("reads the code of a 403 and a wrong password does not look like a logout", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(403, { code: "WRONG_PASSWORD" }));

    const error = await failure("/api/users/me/deletion-request", { method: "POST", body: { password: "x" } });

    expect(error).toBeInstanceOf(ApiError);
    expect(toUiError(error)).toMatchObject({
      kind: "forbidden",
      code: "WRONG_PASSWORD",
      message: "The password is not correct.",
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it("maps ACCOUNT_PENDING_DELETION (403) to its own message", async () => {
    fetchMock.mockResolvedValue(jsonResponse(403, { code: "ACCOUNT_PENDING_DELETION" }));

    const error = await failure("/api/shelves");

    expect(toUiError(error)).toMatchObject({
      kind: "forbidden",
      code: "ACCOUNT_PENDING_DELETION",
      message: "This account is pending deletion. Cancel the deletion to keep using it.",
    });
  });

  it("keeps a 403 without a JSON body (Spring's default CSRF answer) free of a code", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Forbidden</html>", { status: 403 }));

    const error = await failure("/api/shelves");

    expect(error).toMatchObject({ kind: "forbidden", status: 403, code: undefined });
    expect(toUiError(error).message).toBe("You are not allowed to do that.");
  });

  it("turns a 429 into rateLimited with a wait time rounded up to minutes", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, { code: "RATE_LIMITED" }, { "Retry-After": "156" }));

    const error = await failure("/api/auth/login", { method: "POST", body: {} });

    expect(error).toMatchObject({ kind: "rateLimited", status: 429, code: "RATE_LIMITED", retryAfterSeconds: 156 });
    expect(toUiError(error).message).toBe("Too many attempts. Try again in 3 minutes.");
  });

  it("shows short waits in seconds", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, { code: "RATE_LIMITED" }, { "Retry-After": "30" }));

    const error = await failure("/api/auth/login", { method: "POST", body: {} });

    expect(toUiError(error).message).toBe("Too many attempts. Try again in 30 seconds.");
  });

  it("falls back to a generic 429 message when Retry-After is missing", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, { code: "RATE_LIMITED" }));

    const error = await failure("/api/auth/login", { method: "POST", body: {} });

    expect(toUiError(error).message).toBe("Too many attempts. Please try again later.");
  });

  it("still reads the code of a 409", async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { code: "SHELF_NAME_TAKEN" }));

    const error = await failure("/api/shelves", { method: "POST", body: { name: "A" } });

    expect(toUiError(error)).toMatchObject({ kind: "conflict", message: "You already have a shelf with this name." });
  });

  it("ignores a code that is not constant-looking", async () => {
    fetchMock.mockResolvedValue(jsonResponse(403, { code: "<script>alert(1)</script>" }));

    const error = await failure("/api/shelves");

    expect(error).toMatchObject({ code: undefined });
  });

  it("calls the unauthorized handler for a 401 except under /api/auth/", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(401, { code: "INVALID_CREDENTIALS" }));

    await failure("/api/auth/login", { method: "POST", body: {} });
    expect(handler).not.toHaveBeenCalled();

    await failure("/api/shelves");
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("sends credentials, the CSRF header and a JSON body on a POST", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));

    await request("/api/users/me/deletion-request", { method: "POST", body: { password: "pw" } });

    const [url, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Record<string, string>;
    expect(String(url)).toContain("/api/users/me/deletion-request");
    expect(init?.credentials).toBe("include");
    expect(headers["X-XSRF-TOKEN"]).toBe("test-token");
    expect(init?.body).toBe('{"password":"pw"}');
  });

  it("calls the pending-deletion handler for a 403 ACCOUNT_PENDING_DELETION", async () => {
    const handler = vi.fn();
    setPendingDeletionHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(403, { code: "ACCOUNT_PENDING_DELETION" }));

    await failure("/api/shelves");

    expect(handler).toHaveBeenCalledTimes(1);
    setPendingDeletionHandler(null);
  });

  it("keeps the field errors of a 400 and maps known keys to frontend-owned messages", async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, {
      errors: { passwordNotCommon: "server text that must not be shown", unknownKey: "x" },
    }));

    const error = await failure("/api/auth/signup", { method: "POST", body: {} });
    const ui = toUiError(error);

    expect(ui.fieldErrors).toEqual({ passwordNotCommon: "server text that must not be shown", unknownKey: "x" });
    expect(getFieldErrorMessages(ui)).toEqual({
      passwordNotCommon: "This password is too common or too easy to guess.",
    });
  });

  it("tells the connection handler false when fetch fails and true for any HTTP answer", async () => {
    const handler = vi.fn();
    setConnectionHandler(handler);

    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await failure("/api/shelves");
    expect(handler).toHaveBeenLastCalledWith(false);

    fetchMock.mockResolvedValueOnce(jsonResponse(500, {}));
    await failure("/api/shelves");
    expect(handler).toHaveBeenLastCalledWith(true);

    setConnectionHandler(null);
  });

  it("maps ACCESS_DENIED (403) to its own message", async () => {
    fetchMock.mockResolvedValue(jsonResponse(403, { code: "ACCESS_DENIED" }));

    const error = await failure("/api/shelves");

    expect(toUiError(error).message).toBe("The request was rejected. Refresh the page and try again.");
  });

  it("turns a successful non-JSON answer into a server error", async () => {
    fetchMock.mockResolvedValue(new Response("<html></html>", { status: 200 }));

    const error = await failure("/api/shelves");

    expect(error).toMatchObject({ kind: "server", status: 200 });
  });
});

describe("toBookListSearchParams", () => {
  it("sends server-compatible defaults", () => {
    const params = toBookListSearchParams();
    expect(params.get("page")).toBe("0");
    expect(params.get("size")).toBe("24");
    expect(params.get("sort")).toBe("TITLE");
    expect(params.get("direction")).toBe("ASC");
    expect(params.has("q")).toBe(false);
  });

  it("drops q under 2 characters, trims it and cuts it to 50", () => {
    expect(toBookListSearchParams({ q: " a " }).has("q")).toBe(false);
    expect(toBookListSearchParams({ q: "  dune " }).get("q")).toBe("dune");
    expect(toBookListSearchParams({ q: "x".repeat(80) }).get("q")).toHaveLength(50);
  });

  it("adds the filters only when given", () => {
    const params = toBookListSearchParams({ status: "GIVEAWAY", genre: "FANTASY" });
    expect(params.get("status")).toBe("GIVEAWAY");
    expect(params.get("genre")).toBe("FANTASY");
  });
});