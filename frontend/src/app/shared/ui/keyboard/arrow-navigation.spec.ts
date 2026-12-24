import { nextIndex } from './arrow-navigation';

describe('nextIndex', () => {
  it.each([
    ['ArrowRight', 0, 1],
    ['ArrowDown', 2, 3],
    ['ArrowLeft', 3, 2],
    ['ArrowUp', 1, 0],
    ['Home', 4, 0],
    ['End', 1, 5],
  ])('%s from %s goes to %s', (key, current, expected) => {
    expect(nextIndex(key, current, 6)).toBe(expected);
  });

  it('wraps around at both ends', () => {
    expect(nextIndex('ArrowRight', 5, 6)).toBe(0);
    expect(nextIndex('ArrowDown', 5, 6)).toBe(0);
    expect(nextIndex('ArrowLeft', 0, 6)).toBe(5);
    expect(nextIndex('ArrowUp', 0, 6)).toBe(5);
  });

  it('ignores other keys so typing and Tab keep working', () => {
    expect(nextIndex('Tab', 0, 6)).toBeNull();
    expect(nextIndex('a', 0, 6)).toBeNull();
    expect(nextIndex(' ', 0, 6)).toBeNull();
  });

  it('does nothing when there are no items', () => {
    expect(nextIndex('ArrowRight', 0, 0)).toBeNull();
  });
});
