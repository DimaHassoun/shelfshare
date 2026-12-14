import { describe, expect, it } from "vitest";
import { MAX_PAGE_INDEX, parseBookListQuery } from "../utils/bookListQuery.ts";

const parse = (query: string) => parseBookListQuery(new URLSearchParams(query));

describe("parseBookListQuery", () => {
  it("uses safe defaults for an empty URL", () => {
    expect(parse("")).toMatchObject({
      page: 0, size: 24, sort: "ADDED", direction: "DESC",
      status: undefined, genre: undefined, q: undefined, statusUi: "all", genreUi: "all",
    });
  });

  it("falls back to the default for values outside the whitelist", () => {
    const result = parse("sort=password&direction=up&status=SOLD&genre=nope");
    expect(result).toMatchObject({
      sort: "ADDED", direction: "DESC", status: undefined, statusUi: "all", genre: undefined, genreUi: "all",
    });
  });

  it("maps the UI status and genre to server values", () => {
    expect(parse("status=sale&genre=science fiction&sort=TITLE&direction=ASC")).toMatchObject({
      status: "FOR_SALE", statusUi: "sale", genre: "SCIENCE_FICTION", sort: "TITLE", direction: "ASC",
    });
  });

  it("ignores q under 2 characters, trims it and cuts it to 50", () => {
    expect(parse("q=a").q).toBeUndefined();
    expect(parse("q=%20%20a%20").q).toBeUndefined();
    expect(parse("q=%20dune%20").q).toBe("dune");
    expect(parse(`q=${"x".repeat(80)}`).q).toHaveLength(50);
  });

  it("clamps invalid and huge page numbers", () => {
    expect(parse("page=abc").page).toBe(0);
    expect(parse("page=-5").page).toBe(0);
    expect(parse("page=999").page).toBe(MAX_PAGE_INDEX);
    expect(MAX_PAGE_INDEX * 24).toBeLessThanOrEqual(10_000);
    expect(parse("page=3").page).toBe(3);
  });
});