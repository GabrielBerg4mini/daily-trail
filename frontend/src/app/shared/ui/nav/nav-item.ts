export type NavIconName = 'today' | 'week' | 'habits' | 'stats';

/** One destination of the main navigation (the shell decides the list; the nav only draws it). */
export interface NavItem {
  label: string;
  route: string;
  icon: NavIconName;
}
