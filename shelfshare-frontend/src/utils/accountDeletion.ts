import type { MyUserDto } from "../api/dto.ts";

const HOUR_MS = 60 * 60 * 1000;

export function isPendingDeletion(user: Pick<MyUserDto, "accountStatus"> | null | undefined): boolean {
  return user?.accountStatus === "PENDING_DELETION";
}

/** "15 days", "2 hours", or a neutral phrase while the period is unknown. */
export function formatGracePeriod(hours: number | null): string {
  if (hours === null) return "the grace period";
  const inDays = hours % 24 === 0;
  const value = inDays ? hours / 24 : hours;
  return `${value} ${inDays ? "day" : "hour"}${value === 1 ? "" : "s"}`;
}

/** The moment the account is permanently deleted, or null when it cannot be known. */
export function getDeletionDate(requestedAt: string | null | undefined, graceHours: number | null): Date | null {
  if (!requestedAt || graceHours === null) return null;
  const requestedMs = Date.parse(requestedAt);
  if (Number.isNaN(requestedMs)) return null;
  return new Date(requestedMs + graceHours * HOUR_MS);
}

/** Same rule as the server: cancel is refused once now >= requestedAt + grace period. */
export function isGracePeriodOver(requestedAt: string | null | undefined, graceHours: number | null,
  now: Date = new Date()): boolean {
  const deletionDate = getDeletionDate(requestedAt, graceHours);
  return deletionDate !== null && now.getTime() >= deletionDate.getTime();
}