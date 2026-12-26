import { describe, expect, it } from "vitest";
import { GENRE_OPTIONS } from "../api/mappers.ts";
import { genreOptions } from "../types/genres.ts";

describe("genre labels", () => {
  it("are identical in the form list and in the API mapper", () => {
    expect([...genreOptions]).toEqual(GENRE_OPTIONS);
  });
});