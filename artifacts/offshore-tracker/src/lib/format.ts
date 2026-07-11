/** Display formatters for currency and dates, shared across every page. */

import { parseISODate } from './dates';

const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: '€',
  USD: '$',
  RON: 'lei',
};

/** Symbol for a currency code, falling back to the code itself. */
export function currencySymbol(currency: string): string {
  return CURRENCY_SYMBOLS[currency] ?? currency;
}

/** `€1,250.00` — full precision, for totals and detail views. */
export function formatCurrency(amount: number, currency: string): string {
  return `${currencySymbol(currency)}${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** `€1.3k` / `€980` — compact, for chart axes and tight cards. */
export function formatCurrencyCompact(amount: number, currency: string): string {
  const symbol = currencySymbol(currency);
  if (Math.abs(amount) >= 1000) {
    return `${symbol}${(amount / 1000).toLocaleString(undefined, {
      maximumFractionDigits: 1,
    })}k`;
  }
  return `${symbol}${Math.round(amount).toLocaleString()}`;
}

// Date labels below parse with `parseISODate` (timezone-stable) so a value
// stored as UTC midnight never renders one day early in negative timezones.

/** `Jul 10, 2026`. */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  return parseISODate(dateString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** `Jul 10` — no year, for compact rows. */
export function formatDateShort(dateString: string): string {
  if (!dateString) return '';
  return parseISODate(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

/** `Jul 10 – Aug 6, 2026` — collapses a start/end pair into one label. */
export function formatDateRange(start: string, end: string): string {
  if (!start || !end) return '';
  const startDate = parseISODate(start);
  const endDate = parseISODate(end);
  const sameYear = startDate.getFullYear() === endDate.getFullYear();
  const startLabel = startDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endLabel = endDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${startLabel} – ${endLabel}`;
}
