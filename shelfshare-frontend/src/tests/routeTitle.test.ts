import { describe, expect, it } from "vitest";
import { getRouteTitle } from "../utils/routeTitle.ts";

describe("getRouteTitle", () => {
  it("uses the deepest route that has a title, with its params", () => {
    const matches = [
      { params: {} },
      { params: { username: "marta" }, handle: { title: ({ username }: { username?: string }) => `${username}'s library` } },
    ];
    expect(getRouteTitle(matches)).toBe("marta's library | ShelfShare");
  });

  it("falls back to the app name", () => {
    expect(getRouteTitle([{ params: {} }])).toBe("ShelfShare");
  });
});