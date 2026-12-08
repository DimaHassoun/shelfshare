import type { MyUserDto } from "../api/dto.ts";

/** Mirrors UserService.DELETION_GRACE_PERIOD on the server, which stays the authority. */
export const GRACE_PERIOD_DAYS = 15;

const DAY_MS = 24 * 60 * 60 * 1000;

export function isPendingDeletion(user: Pick<MyUserDto, "accountStatus"> | null | undefined): boolean {
  return user?.accountStatus === "PENDING_DELETION";
}

/** The moment the account is permanently deleted, or null when the timestamp is missing or invalid. */
export function getDeletionDate(requestedAt: string | null | undefined): Date | null {
  if (!requestedAt) return null;
  const requestedMs = Date.parse(requestedAt);
  if (Number.isNaN(requestedMs)) return null;
  return new Date(requestedMs + GRACE_PERIOD_DAYS * DAY_MS);
}

/** Same rule as the server: cancel is refused once now >= requestedAt + grace period. */
export function isGracePeriodOver(requestedAt: string | null | undefined, now: Date = new Date()): boolean {
  const deletionDate = getDeletionDate(requestedAt);
  return deletionDate !== null && now.getTime() >= deletionDate.getTime();
}