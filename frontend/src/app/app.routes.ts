import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in · Daily Trail',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Create account · Daily Trail',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'today',
    title: 'Today · Daily Trail',
    canActivate: [authGuard],
    loadComponent: () => import('./features/today/pages/today-page').then((m) => m.TodayPage),
  },
  {
    path: 'habits',
    title: 'Habits · Daily Trail',
    canActivate: [authGuard],
    loadComponent: () => import('./features/habits/pages/habits-page').then((m) => m.HabitsPage),
  },
  {
    path: 'habits/new',
    title: 'New habit · Daily Trail',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/habits/pages/habit-form-page').then((m) => m.HabitFormPage),
  },
  {
    path: 'habits/:id/edit',
    title: 'Edit habit · Daily Trail',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/habits/pages/habit-form-page').then((m) => m.HabitFormPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'today' },
  // Stopgap until the "not found" page exists: unknown paths go to /today (the guard sends anonymous users to /login).
  { path: '**', redirectTo: 'today' },
];
