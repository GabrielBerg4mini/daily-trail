import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in · TrilhaDiária',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Create account · TrilhaDiária',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'today',
    title: 'Today · TrilhaDiária',
    canActivate: [authGuard],
    loadComponent: () => import('./features/today/pages/today-page').then((m) => m.TodayPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'today' },
  // Stopgap until the "not found" page exists: unknown paths go to /today (the guard sends anonymous users to /login).
  { path: '**', redirectTo: 'today' },
];
