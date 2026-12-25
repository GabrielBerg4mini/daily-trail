/**
 * ISO-8601 weekdays (1 = Monday ... 7 = Sunday), the numbers the API stores, Monday first.
 * `short` is what is seen; `short + rest` is the full name that assistive technology reads, so
 * the accessible name always contains the visible text (WCAG 2.5.3). The `rest` span must stay
 * inline (see `docs/02-design-system.md`): a blockified span turns "Mon" + "day" into "Mon day".
 */
export const WEEKDAYS = [
  { iso: 1, short: 'Mon', rest: 'day' },
  { iso: 2, short: 'Tue', rest: 'sday' },
  { iso: 3, short: 'Wed', rest: 'nesday' },
  { iso: 4, short: 'Thu', rest: 'rsday' },
  { iso: 5, short: 'Fri', rest: 'day' },
  { iso: 6, short: 'Sat', rest: 'urday' },
  { iso: 7, short: 'Sun', rest: 'day' },
] as const;
