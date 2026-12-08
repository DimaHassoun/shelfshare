import { describe, expect, it } from "vitest";
import { getDeletionDate, isGracePeriodOver, isPendingDeletion } from "../utils/accountDeletion.ts";

describe("accountDeletion helpers", () => {
  it("detects a pending account", () => {
    expect(isPendingDeletion({ accountStatus: "PENDING_DELETION" })).toBe(true);
    expect(isPendingDeletion({ accountStatus: "ACTIVE" })).toBe(false);
    expect(isPendingDeletion(null)).toBe(false);
  });

  it("adds the 15-day grace period to the request time", () => {
    expect(getDeletionDate("2026-12-01T10:00:00Z")?.toISOString()).toBe("2026-12-16T10:00:00.000Z");
  });

  it("returns null for a missing or invalid timestamp", () => {
    expect(getDeletionDate(null)).toBeNull();
    expect(getDeletionDate("not a date")).toBeNull();
  });

  it("matches the server rule: over exactly at requestedAt + 15 days", () => {
    const requestedAt = "2026-12-01T10:00:00Z";
    expect(isGracePeriodOver(requestedAt, new Date("2026-12-16T09:59:59Z"))).toBe(false);
    expect(isGracePeriodOver(requestedAt, new Date("2026-12-16T10:00:00Z"))).toBe(true);
  });
});