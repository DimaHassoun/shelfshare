import { describe, expect, it } from "vitest";
import { getNameError } from "../types/users.ts";

describe("getNameError", () => {
  it("accepts a plain name", () => {
    expect(getNameError("Marta", "First name")).toBeNull();
  });

  it("rejects blank, too long and whitespace like the server", () => {
    expect(getNameError("   ", "First name")).toBe("First name is required");
    expect(getNameError("a".repeat(51), "Last name")).toBe("Last name must be at most 50 characters");
    expect(getNameError("Mary Ann", "First name")).toBe("First name must not contain spaces");
    expect(getNameError("Marta ", "First name")).toBe("First name must not contain spaces");
  });
});