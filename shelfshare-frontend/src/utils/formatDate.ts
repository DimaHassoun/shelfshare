// One place for the date locale and time zone, so other languages can be added later.
const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Jerusalem", // Handles winter and summer time automatically.
});

/** Formats a UTC ISO timestamp as Israel date and time. Returns an empty string for an invalid value. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : dateTimeFormatter.format(date);
}