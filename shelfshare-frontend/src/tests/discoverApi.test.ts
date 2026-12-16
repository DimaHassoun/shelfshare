import { beforeEach, describe, expect, it, vi } from "vitest";
import * as http from "../api/http.ts";
import { fetchDiscoverBooks, fetchDiscoverPage } from "../api/discoverApi.ts";

vi.mock("../api/http.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/http.ts")>()),
  request: vi.fn(),
}));

const lastUrl = () => String(vi.mocked(http.request).mock.calls.at(-1)?.[0]);

describe("fetchDiscoverPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(http.request).mockResolvedValue({ items: [], page: 0, size: 12, total: 0, totalPages: 0 });
  });

  it("sends paging and sort only when no filter is set", async () => {
    await fetchDiscoverPage({ page: 1, size: 12, sort: "NAME" });
    const params = new URL(lastUrl(), "http://x").searchParams;
    expect(params.get("page")).toBe("1");
    expect(params.get("sort")).toBe("NAME");
    expect(params.has("cityCode")).toBe(false);
    expect(params.has("q")).toBe(false);
  });

  it("adds cityCode, and q only when it has 2 or more characters (trimmed, cut to 50)", async () => {
    await fetchDiscoverPage({ page: 0, size: 12, sort: "USERNAME", cityCode: 4000, q: "  mar " });
    let params = new URL(lastUrl(), "http://x").searchParams;
    expect(params.get("cityCode")).toBe("4000");
    expect(params.get("q")).toBe("mar");

    await fetchDiscoverPage({ page: 0, size: 12, sort: "USERNAME", q: "m" });
    expect(new URL(lastUrl(), "http://x").searchParams.has("q")).toBe(false);

    await fetchDiscoverPage({ page: 0, size: 12, sort: "USERNAME", q: "x".repeat(80) });
    params = new URL(lastUrl(), "http://x").searchParams;
    expect(params.get("q")).toHaveLength(50);
  });
});

describe("fetchDiscoverBooks", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(http.request).mockResolvedValue({ items: [], page: 0, size: 12, total: 0, totalPages: 0 });
  });

  it("defaults to newest first with the Discover page size and adds cityCode", async () => {
    await fetchDiscoverBooks({ cityCode: 4000, status: "GIVEAWAY" });
    const url = lastUrl();
    expect(url.startsWith("/api/books?")).toBe(true);
    const params = new URL(url, "http://x").searchParams;
    expect(params.get("sort")).toBe("ADDED");
    expect(params.get("direction")).toBe("DESC");
    expect(params.get("size")).toBe("12");
    expect(params.get("cityCode")).toBe("4000");
    expect(params.get("status")).toBe("GIVEAWAY");
  });
});