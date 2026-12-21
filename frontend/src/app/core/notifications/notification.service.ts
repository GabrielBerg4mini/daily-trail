import { Injectable, signal } from '@angular/core';

export type NotificationKind = 'success' | 'error' | 'info';

export interface AppNotification {
  readonly id: number;
  readonly kind: NotificationKind;
  readonly message: string;
}

/**
 * Message queue for the user. It only holds state: the toast component (T-017) renders it,
 * reading `items()` and calling `dismiss()` on close. This way interceptors and screens can already
 * report errors without depending on a visual component that does not exist yet.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly state = signal<readonly AppNotification[]>([]);
  private nextId = 1;

  readonly items = this.state.asReadonly();

  show(kind: NotificationKind, message: string): number {
    const id = this.nextId++;
    this.state.update((items) => [...items, { id, kind, message }]);
    return id;
  }

  success(message: string): number {
    return this.show('success', message);
  }

  error(message: string): number {
    return this.show('error', message);
  }

  info(message: string): number {
    return this.show('info', message);
  }

  dismiss(id: number): void {
    this.state.update((items) => items.filter((item) => item.id !== id));
  }

  clear(): void {
    this.state.set([]);
  }
}
