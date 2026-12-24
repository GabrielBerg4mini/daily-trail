import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { WeekdayPicker } from './weekday-picker';

@Component({
  imports: [ReactiveFormsModule, WeekdayPicker],
  template: `<app-weekday-picker label="Repeat on" [formControl]="control" />`,
})
class HostComponent {
  readonly control = new FormControl<number[]>([1, 2, 3, 4, 5], { nonNullable: true });
}

describe('WeekdayPicker', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const days = () => Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
  const pressed = () =>
    days()
      .filter((d) => d.getAttribute('aria-pressed') === 'true')
      .map((d) => d.querySelector('.weekday-picker__short')?.textContent?.trim());
  const key = (index: number, name: string) =>
    days()[index]?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
  const error = () => root.querySelector<HTMLElement>('.weekday-picker__error');

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function leaveGroup(): Promise<void> {
    days()[0]?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await render();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  it('is a named group of 7 toggle buttons, Monday first (ISO 1..7)', () => {
    expect(root.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Repeat on');
    const shortNames = Array.from(root.querySelectorAll('.weekday-picker__short')).map((e) =>
      e.textContent?.trim(),
    );
    expect(shortNames).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });

  it('names each day in full, and the name contains the visible text (WCAG 2.5.3)', () => {
    const names = days().map((d) => d.textContent?.replace(/\s+/g, ''));

    expect(names).toEqual([
      'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
    ]); // prettier-ignore
    expect(days().every((d) => !d.hasAttribute('aria-label'))).toBe(true);
  });

  it('shows the days written by the form with aria-pressed', () => {
    expect(pressed()).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  });

  it('toggles a day on and off, keeping the ISO numbers sorted', async () => {
    days()[6]?.click(); // Sun
    await render();
    expect(host.control.value).toEqual([1, 2, 3, 4, 5, 7]);

    days()[5]?.click(); // Sat, between others
    await render();
    expect(host.control.value).toEqual([1, 2, 3, 4, 5, 6, 7]);

    days()[0]?.click(); // Mon off
    await render();
    expect(host.control.value).toEqual([2, 3, 4, 5, 6, 7]);
  });

  it('does not mutate the array it received', async () => {
    const original = [1, 2];
    host.control.setValue(original);
    await render();

    days()[2]?.click();
    await render();

    expect(original).toEqual([1, 2]);
  });

  describe('keyboard', () => {
    it('keeps one tab stop: the first pressed day', () => {
      expect(days().map((d) => d.tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1]);
    });

    it('falls back to the first day when none is pressed', async () => {
      host.control.setValue([]);
      await render();

      expect(days()[0]?.tabIndex).toBe(0);
    });

    it('arrows move the focus but do not change the days', async () => {
      key(0, 'ArrowRight');
      await render();

      expect(document.activeElement).toBe(days()[1]);
      expect(host.control.value).toEqual([1, 2, 3, 4, 5]);
    });

    it('wraps around and supports Home/End', async () => {
      key(0, 'ArrowLeft');
      await render();
      expect(document.activeElement).toBe(days()[6]);

      key(6, 'Home');
      await render();
      expect(document.activeElement).toBe(days()[0]);

      key(0, 'End');
      await render();
      expect(document.activeElement).toBe(days()[6]);
    });

    it('moves the tab stop with the focus', async () => {
      key(0, 'ArrowRight');
      await render();

      expect(days().map((d) => d.tabIndex)).toEqual([-1, 0, -1, -1, -1, -1, -1]);
    });
  });

  describe('"no day" error', () => {
    beforeEach(async () => {
      host.control.setValue([]);
      await render();
    });

    it('stays quiet until the user has been in the group', () => {
      expect(error()).toBeNull();
    });

    it('shows an alert once touched with nothing selected', async () => {
      await leaveGroup();

      expect(error()?.textContent).toContain('Select at least one day');
      expect(error()?.getAttribute('role')).toBe('alert');
    });

    it('links the message to the group and flags it invalid', async () => {
      await leaveGroup();
      const group = root.querySelector('[role="group"]');

      expect(group?.getAttribute('aria-describedby')).toBe(error()?.id);
      expect(group?.getAttribute('aria-invalid')).toBe('true');
    });

    it('goes away when a day is picked', async () => {
      await leaveGroup();

      days()[0]?.click();
      await render();

      expect(error()).toBeNull();
    });

    it('does not show when the group has days', async () => {
      host.control.setValue([3]);
      await render();
      await leaveGroup();

      expect(error()).toBeNull();
    });
  });

  it('is read-only when disabled', async () => {
    host.control.disable();
    await render();

    days()[6]?.click();
    await render();

    expect(days().every((d) => d.disabled)).toBe(true);
    expect(host.control.value).toEqual([1, 2, 3, 4, 5]);
  });

  it('marks the control as touched when focus leaves the group', async () => {
    expect(host.control.touched).toBe(false);

    await leaveGroup();

    expect(host.control.touched).toBe(true);
  });
});
