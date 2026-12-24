/**
 * Where the focus goes for a key inside a roving-tabindex widget (radio group, toggle bar).
 * Returns `null` for keys the widget must leave alone (Tab, letters, Space...).
 * Right/Down go forward, Left/Up go back, both wrap around (WAI-ARIA radio group pattern).
 */
export function nextIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (current + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
