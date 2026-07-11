/**
 * Live "am I onboard or home right now?" status — derived purely from shift
 * date ranges versus today. No backend field is needed; a shift is "current"
 * whenever today falls inside its embark/disembark window.
 */
import type { Shift } from '@workspace/api-client-react';
import { diffDays, inclusiveDays, parseISODate, startOfDay } from './dates';

export type LiveStatus =
  | {
      state: 'onboard';
      currentShift: Shift;
      /** 1-based day within the rotation (day 1 = embark day). */
      dayOfRotation: number;
      totalDays: number;
      daysRemaining: number;
      /** Completion percentage, clamped 0–100. */
      progress: number;
      nextShift?: Shift;
    }
  | {
      state: 'home';
      lastShift?: Shift;
      nextShift?: Shift;
      daysSinceLast?: number;
      daysUntilNext?: number;
    };

/** Chronological copy of the shifts, earliest embark first. */
export function sortShiftsByStart(shifts: Shift[]): Shift[] {
  return [...shifts].sort(
    (a, b) => parseISODate(a.startDate).getTime() - parseISODate(b.startDate).getTime(),
  );
}

/** The shift whose date range contains `today`, if any. */
export function getCurrentShift(shifts: Shift[], today: Date = new Date()): Shift | undefined {
  const t = startOfDay(today);
  return shifts.find(
    (s) => parseISODate(s.startDate) <= t && parseISODate(s.endDate) >= t,
  );
}

/** Computes the full onboard/home status snapshot for `today`. */
export function getLiveStatus(shifts: Shift[], today: Date = new Date()): LiveStatus {
  const t = startOfDay(today);
  const sorted = sortShiftsByStart(shifts);

  const currentShift = getCurrentShift(sorted, t);
  const nextShift = sorted.find((s) => parseISODate(s.startDate) > t);

  if (currentShift) {
    const start = parseISODate(currentShift.startDate);
    const end = parseISODate(currentShift.endDate);
    const dayOfRotation = inclusiveDays(start, t);
    const daysRemaining = diffDays(t, end);
    const progress = Math.min(
      100,
      Math.max(0, Math.round((dayOfRotation / currentShift.totalDays) * 100)),
    );
    return {
      state: 'onboard',
      currentShift,
      dayOfRotation,
      totalDays: currentShift.totalDays,
      daysRemaining,
      progress,
      nextShift,
    };
  }

  const lastShift = [...sorted].reverse().find((s) => parseISODate(s.endDate) < t);
  return {
    state: 'home',
    lastShift,
    nextShift,
    daysSinceLast: lastShift ? diffDays(parseISODate(lastShift.endDate), t) : undefined,
    daysUntilNext: nextShift ? diffDays(t, parseISODate(nextShift.startDate)) : undefined,
  };
}
