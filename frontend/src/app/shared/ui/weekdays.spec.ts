import { WEEKDAYS } from './weekdays';

describe('WEEKDAYS', () => {
  it('lists the 7 ISO weekdays, Monday first', () => {
    expect(WEEKDAYS.map((day) => day.iso)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('gives each day a short visible name that starts its full name (WCAG 2.5.3)', () => {
    for (const day of WEEKDAYS) {
      expect(day.short).toHaveLength(3);
      expect(`${day.short}${day.rest}`.startsWith(day.short)).toBe(true);
    }
    expect(WEEKDAYS.map((day) => `${day.short}${day.rest}`)).toEqual([
      'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
    ]); // prettier-ignore
  });
});
