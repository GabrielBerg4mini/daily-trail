import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { Color, Icon } from '../../models/api.types';
import { HabitCard } from './habit-card';

@Component({
  imports: [HabitCard],
  template: `
    <app-habit-card
      [name]="name()"
      [color]="color()"
      [icon]="icon()"
      [done]="done()"
      [streak]="streak()"
      [archived]="archived()"
      [saving]="saving()"
      [error]="error()"
      (toggled)="events.push($event)"
    />
  `,
})
class HostComponent {
  readonly name = signal('Drink water');
  readonly color = signal<Color>('coral');
  readonly icon = signal<Icon>('water');
  readonly done = signal(false);
  readonly streak = signal<number | null>(12);
  readonly archived = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly events: boolean[] = [];
}

describe('HabitCard', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const card = () => {
    const found = root.querySelector<HTMLElement>('.habit-card');
    if (!found) throw new Error('card not rendered');
    return found;
  };
  const checkbox = () => {
    const found = root.querySelector<HTMLButtonElement>('button[role="checkbox"]');
    if (!found) throw new Error('checkbox not rendered');
    return found;
  };

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  describe('accessible checkbox', () => {
    it('is a native button with role="checkbox", so Space and Enter work out of the box', () => {
      expect(checkbox().tagName).toBe('BUTTON');
      expect(checkbox().getAttribute('type')).toBe('button');
    });

    it('exposes the done state with aria-checked', async () => {
      expect(checkbox().getAttribute('aria-checked')).toBe('false');

      host.done.set(true);
      await render();

      expect(checkbox().getAttribute('aria-checked')).toBe('true');
    });

    it('is named by the habit title (the icon is decorative)', () => {
      expect(checkbox().textContent).toContain('Drink water');
      expect(checkbox().querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    });
  });

  describe('toggling', () => {
    it('asks for done when the card is pending', () => {
      checkbox().click();

      expect(host.events).toEqual([true]);
    });

    it('asks for pending when the card is done', async () => {
      host.done.set(true);
      await render();

      checkbox().click();

      expect(host.events).toEqual([false]);
    });

    it('does not change by itself: the parent owns the state (store)', async () => {
      checkbox().click();
      await render();

      expect(checkbox().getAttribute('aria-checked')).toBe('false');
    });
  });

  describe('streak text', () => {
    const meta = () => root.querySelector('.habit-card__meta')?.textContent?.trim();

    it.each([
      [12, '12-day streak'],
      [1, '1-day streak'],
      [0, 'No streak yet'],
    ])('shows %s as "%s"', async (streak, text) => {
      host.streak.set(streak);
      await render();

      expect(meta()).toBe(text);
    });

    it('shows nothing when the streak is unknown', async () => {
      host.streak.set(null);
      await render();

      expect(root.querySelector('.habit-card__meta')).toBeNull();
    });
  });

  describe('look', () => {
    it.each<Color>(['coral', 'mustard', 'olive', 'teal', 'blue', 'lilac'])(
      'applies the %s habit color modifier',
      async (color) => {
        host.color.set(color);
        await render();

        expect(card().classList).toContain(`habit-card--habit-${color}`);
      },
    );

    it('draws the habit icon', async () => {
      host.icon.set('book');
      await render();

      expect(root.querySelector('.habit-card__icon app-icon')).not.toBeNull();
    });

    it('marks the done state', async () => {
      expect(card().classList).not.toContain('habit-card--done');

      host.done.set(true);
      await render();

      expect(card().classList).toContain('habit-card--done');
    });
  });

  describe('archived', () => {
    beforeEach(async () => {
      host.archived.set(true);
      await render();
    });

    it('is read-only: disabled and ignores clicks', () => {
      checkbox().click();

      expect(checkbox().disabled).toBe(true);
      expect(host.events).toEqual([]);
    });

    it('says it is archived', () => {
      expect(card().classList).toContain('habit-card--archived');
      expect(checkbox().textContent).toContain('Archived');
    });
  });

  describe('saving', () => {
    beforeEach(async () => {
      host.saving.set(true);
      await render();
    });

    it('announces the busy state', () => {
      expect(checkbox().getAttribute('aria-busy')).toBe('true');
      expect(card().classList).toContain('habit-card--saving');
    });

    it('keeps accepting taps: the optimistic effect queues the calls per habit and date (ADR-0005)', () => {
      checkbox().click();

      expect(host.events).toEqual([true]);
    });
  });

  describe('error', () => {
    beforeEach(async () => {
      host.error.set('Could not save. Tap to try again.');
      await render();
    });

    it('shows the message outside the button, as an alert', () => {
      const message = root.querySelector<HTMLElement>('.habit-card__error');

      expect(message?.textContent).toContain('Could not save');
      expect(message?.getAttribute('role')).toBe('alert');
      expect(checkbox().contains(message)).toBe(false);
      expect(card().classList).toContain('habit-card--error');
    });

    it('links the message to the checkbox with aria-describedby', () => {
      const message = root.querySelector<HTMLElement>('.habit-card__error');

      expect(message?.id).toBeTruthy();
      expect(checkbox().getAttribute('aria-describedby')).toBe(message?.id);
    });

    it('still lets the user retry by tapping', () => {
      checkbox().click();

      expect(host.events).toEqual([true]);
    });

    it('clears the error state when the message goes away', async () => {
      host.error.set(null);
      await render();

      expect(root.querySelector('.habit-card__error')).toBeNull();
      expect(checkbox().getAttribute('aria-describedby')).toBeNull();
    });
  });
});
