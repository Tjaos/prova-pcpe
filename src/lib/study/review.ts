export const REVIEW_INTERVALS = [1, 3, 7, 15, 30] as const;

export function nextReviewDate(date: Date, intervalDays: number, timezone = "America/Recife") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const local = new Date(`${values.year}-${values.month}-${values.day}T12:00:00Z`);
  local.setUTCDate(local.getUTCDate() + intervalDays);
  return local.toISOString().slice(0, 10);
}
