import { describe, expect, it } from "vitest";
import { getDeletionDate, isGracePeriodOver, isPendingDeletion } from "../utils/accountDeletion.ts";
import { formatGracePeriod } from "../utils/accountDeletion.ts";

describe("accountDeletion helpers", () => {
  it("detects a pending account", () => {
    expect(isPendingDeletion({ accountStatus: "PENDING_DELETION" })).toBe(true);
    expect(isPendingDeletion({ accountStatus: "ACTIVE" })).toBe(false);
    expect(isPendingDeletion(null)).toBe(false);
  });

  it("adds the server's grace period to the request time", () => {
    expect(getDeletionDate("2026-12-01T10:00:00Z", 360)?.toISOString()).toBe("2026-12-16T10:00:00.000Z");
    expect(formatGracePeriod(360)).toBe("15 days");
    expect(formatGracePeriod(2)).toBe("2 hours");
  });

  it("matches the server rule: over exactly at the end of the period", () => {
    const requestedAt = "2026-12-01T10:00:00Z";
    expect(isGracePeriodOver(requestedAt, 2, new Date("2026-12-01T11:59:59Z"))).toBe(false);
    expect(isGracePeriodOver(requestedAt, 2, new Date("2026-12-01T12:00:00Z"))).toBe(true);
  });

  it("does not guess when the time or the period is unknown", () => {
    expect(getDeletionDate(null, 360)).toBeNull();
    expect(getDeletionDate("not a date", 360)).toBeNull();
    expect(getDeletionDate("2026-12-01T10:00:00Z", null)).toBeNull();
    expect(isGracePeriodOver("2026-12-01T10:00:00Z", null)).toBe(false);
    expect(formatGracePeriod(null)).toBe("the grace period");
  });
});