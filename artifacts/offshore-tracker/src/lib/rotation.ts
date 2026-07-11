/**
 * Rotation prediction — pure functions, no React, no I/O.
 *
 * Given a user's rotation scheme (start date + days on/off), we project the
 * repeating on-duty windows forward. Used by the calendar overlay and by the
 * dashboard's "upcoming rotations" list.
 */
import { addDays, diffDays, parseISODate, startOfDay, toISODate } from './dates';

export interface RotationSettings {
  rotationStartDate?: string | null;
  rotationOnDays?: number | null;
  rotationOffDays?: number | null;
}

export interface RotationPeriod {
  startDate: Date;
  endDate: Date;
}

/** True when the settings describe a complete, usable rotation scheme. */
export function hasRotationScheme(settings?: RotationSettings | null): boolean {
  return Boolean(
    settings?.rotationStartDate && settings.rotationOnDays && settings.rotationOffDays,
  );
}

/**
 * Projects on-duty windows between `from` and `until`, keeping only windows
 * whose end is today or later. The cursor is fast-forwarded to the current
 * cycle first so we don't loop over years of history.
 */
export function predictRotationPeriods(
  settings: RotationSettings | undefined | null,
  { from = new Date(), until }: { from?: Date; until: Date },
): RotationPeriod[] {
  if (!hasRotationScheme(settings)) return [];

  const onDays = settings!.rotationOnDays!;
  const offDays = settings!.rotationOffDays!;
  const cycleDays = onDays + offDays;
  const today = startOfDay(from);

  let cursor = parseISODate(settings!.rotationStartDate!);
  if (cursor < today) {
    const cyclesSince = Math.floor(diffDays(cursor, today) / cycleDays);
    cursor = addDays(cursor, cyclesSince * cycleDays);
  }

  const periods: RotationPeriod[] = [];
  while (cursor < until) {
    const periodEnd = addDays(cursor, onDays - 1);
    if (periodEnd >= today) {
      periods.push({ startDate: cursor, endDate: periodEnd });
    }
    cursor = addDays(cursor, cycleDays);
  }
  return periods;
}

/** Calendar helper: predict through the end of the year after `year`. */
export function predictRotationPeriodsForYear(
  settings: RotationSettings | undefined | null,
  year: number,
  from: Date = new Date(),
): RotationPeriod[] {
  return predictRotationPeriods(settings, { from, until: new Date(year + 2, 0, 1) });
}

/**
 * The next `count` predicted rotations that have NOT yet been saved as real
 * shifts (matched by start date). Powers the dashboard's upcoming list, where
 * each entry can be tapped to become a planned shift.
 */
export function predictUpcomingRotations(
  settings: RotationSettings | undefined | null,
  existingShifts: Array<{ startDate: string }>,
  count: number,
  from: Date = new Date(),
): RotationPeriod[] {
  if (!hasRotationScheme(settings)) return [];

  const until = new Date(startOfDay(from).getFullYear() + 6, 0, 1);
  const savedStarts = new Set(existingShifts.map((s) => s.startDate.slice(0, 10)));

  return predictRotationPeriods(settings, { from, until })
    .filter((period) => !savedStarts.has(toISODate(period.startDate)))
    .slice(0, count);
}
