/**
 * Earnings aggregation — pure helpers that reshape the API's per-month
 * earnings summary and shift list into the groupings the Earnings page shows
 * (by year, by month, per shift). Kept out of the component so the view stays
 * declarative and the maths stays testable.
 */
import type { Shift } from '@workspace/api-client-react';
import { parseISODate } from './dates';

/** One row of the `GET /shifts/earnings-summary` response. */
export interface EarningsRow {
  year: number;
  month: number;
  earnings: number;
  days: number;
  currency: string;
}

export interface YearGroup {
  year: number;
  earnings: number;
  days: number;
  currency: string;
  months: EarningsRow[];
}

/** Descending list of distinct years present in the summary. */
export function listYears(summary: EarningsRow[]): number[] {
  return [...new Set(summary.map((row) => row.year))].sort((a, b) => b - a);
}

/** Groups monthly rows into year totals, newest year first. */
export function groupByYear(summary: EarningsRow[]): YearGroup[] {
  const groups = new Map<number, YearGroup>();
  for (const row of summary) {
    let group = groups.get(row.year);
    if (!group) {
      group = { year: row.year, earnings: 0, days: 0, currency: row.currency, months: [] };
      groups.set(row.year, group);
    }
    group.earnings += row.earnings;
    group.days += row.days;
    group.months.push(row);
  }
  return [...groups.values()].sort((a, b) => b.year - a.year);
}

/** Filters + sorts monthly rows for the "by month" view (`"all"` = no filter). */
export function filterMonths(summary: EarningsRow[], yearFilter: string): EarningsRow[] {
  const rows =
    yearFilter === 'all' ? summary : summary.filter((row) => row.year === Number(yearFilter));
  return [...rows].sort((a, b) => (b.year !== a.year ? b.year - a.year : b.month - a.month));
}

/** Shifts sorted by embark date, newest first. */
export function sortShiftsByStartDesc(shifts: Shift[]): Shift[] {
  return [...shifts].sort(
    (a, b) => parseISODate(b.startDate).getTime() - parseISODate(a.startDate).getTime(),
  );
}

/** Sum of earnings across shifts. */
export function sumEarnings(shifts: Shift[]): number {
  return shifts.reduce((total, shift) => total + (shift.earnings ?? 0), 0);
}

/** Best-effort currency to label totals with (summary wins, then shifts). */
export function resolveCurrency(summary?: EarningsRow[], shifts?: Shift[]): string {
  return summary?.[0]?.currency ?? shifts?.[0]?.currency ?? 'EUR';
}
