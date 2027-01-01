import { WEEKDAYS } from '../../../shared/ui/weekdays';

/** "Every day" or the picked days in week order ("Mon · Wed · Fri"). Repeated or unknown numbers are ignored. */
export function frequencyLabel(weekdays: readonly number[]): string {
  const picked = WEEKDAYS.filter((day) => weekdays.includes(day.iso));

  if (picked.length === WEEKDAYS.length) {
    return 'Every day';
  }

  return picked.map((day) => day.short).join(' · ');
}
