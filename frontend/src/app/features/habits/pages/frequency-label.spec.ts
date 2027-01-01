import { frequencyLabel } from './frequency-label';

describe('frequencyLabel', () => {
  it('says "Every day" when all seven days are picked', () => {
    expect(frequencyLabel([1, 2, 3, 4, 5, 6, 7])).toBe('Every day');
  });

  it('lists the days, Monday first, separated by a dot', () => {
    expect(frequencyLabel([1, 3, 5])).toBe('Mon · Wed · Fri');
  });

  it('puts the days in weekday order whatever the order given', () => {
    expect(frequencyLabel([7, 2, 5])).toBe('Tue · Fri · Sun');
  });

  it('handles a single day', () => {
    expect(frequencyLabel([6])).toBe('Sat');
  });

  it('ignores repeated or unknown numbers instead of printing them', () => {
    expect(frequencyLabel([1, 1, 9, 0, 3])).toBe('Mon · Wed');
  });

  it('is empty (not "Every day") for an empty list', () => {
    expect(frequencyLabel([])).toBe('');
  });
});
