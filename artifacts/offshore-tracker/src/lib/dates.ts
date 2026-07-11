/**
 * Small, timezone-stable date helpers built on the native `Date`.
 *
 * All comparisons the app cares about are day-granular (a shift covers whole
 * days), so every helper normalises to local midnight to avoid off-by-one
 * drift caused by parsing `yyyy-MM-dd` strings as UTC.
 */

const MS_PER_DAY = 86_400_000;

/** Returns a new `Date` set to local midnight of the given date. */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function diffDays(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / MS_PER_DAY);
}

/** Inclusive day span between two dates (same day → 1). */
export function inclusiveDays(from: Date, to: Date): number {
  return diffDays(from, to) + 1;
}

/** Returns a new `Date` offset by `n` days (may be negative). */
export function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** Formats a `Date` as a local `yyyy-MM-dd` string. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses a `yyyy-MM-dd` (or full ISO) string into a local-midnight `Date`
 * representing that exact *calendar* day. We read the leading `yyyy-MM-dd`
 * directly instead of letting `Date` interpret the timezone, so a value stored
 * as UTC midnight (e.g. `2026-07-01T00:00:00.000Z`) never drifts to the
 * previous day for users in negative-offset timezones.
 */
export function parseISODate(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}
