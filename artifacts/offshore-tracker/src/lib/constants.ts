/** App-wide constants shared across pages and business logic. */

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const CURRENCIES = ['EUR', 'USD', 'RON'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Human labels for the currency picker. */
export const CURRENCY_OPTIONS: { value: Currency; label: string }[] = [
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'RON', label: 'RON (lei)' },
];

/** Selectable rotation patterns (days on / days off). */
export const ROTATION_PRESETS = [
  { label: '28 on / 28 off', on: 28, off: 28 },
  { label: '14 on / 14 off', on: 14, off: 14 },
  { label: '21 on / 21 off', on: 21, off: 21 },
  { label: '28 on / 14 off', on: 28, off: 14 },
  { label: '7 on / 7 off', on: 7, off: 7 },
] as const;

/** How many predicted rotations the dashboard surfaces at a glance. */
export const UPCOMING_ROTATIONS_COUNT = 6;
