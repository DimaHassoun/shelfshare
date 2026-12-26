import { describe, expect, it } from "vitest";
import { formatDate } from "../utils/formatDate.ts";

describe("formatDate", () => {
  it("shows Israel time in winter (UTC+2) and in summer (UTC+3)", () => {
    expect(formatDate("2026-12-23T08:00:00Z")).toContain("10:00");
    expect(formatDate("2026-07-01T07:00:00Z")).toContain("10:00");
  });

  it("moves to the next day when Israel is already past midnight", () => {
    const text = formatDate("2026-12-22T22:30:00Z");
    expect(text).toContain("23 Dec 2026");
    expect(text).toContain("00:30");
  });
});