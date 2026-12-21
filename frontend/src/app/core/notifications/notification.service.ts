import { Injectable, signal } from '@angular/core';

export type NotificationKind = 'success' | 'error' | 'info';

export interface AppNotification {
  readonly id: number;
  readonly kind: NotificationKind;
  readonly message: string;
}

/**
 * Fila de mensagens para o usuário. Só guarda o estado: quem exibe é o componente toast (T-017),
 * que lê `items()` e chama `dismiss()` ao fechar. Assim os interceptors e as telas já podem avisar
 * erros sem depender de um componente visual que ainda não existe.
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
