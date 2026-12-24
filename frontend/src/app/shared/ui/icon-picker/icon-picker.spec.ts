import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import type { Icon } from '../../models/api.types';
import { IconPicker } from './icon-picker';

@Component({
  imports: [ReactiveFormsModule, IconPicker],
  template: `<app-icon-picker label="Icon" [formControl]="control" />`,
})
class HostComponent {
  readonly control = new FormControl<Icon | null>(null);
}

describe('IconPicker', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const options = () => Array.from(root.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
  const key = (index: number, name: string) =>
    options()[index]?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));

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

  it('is a named radiogroup with the 12 contract icons', () => {
    expect(root.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe('Icon');
    expect(options()).toHaveLength(12);
    expect(options()[0]?.getAttribute('aria-label')).toBe('Water');
    expect(options()[11]?.getAttribute('aria-label')).toBe('Heart');
  });

  it('draws the icon inside each option', () => {
    expect(options().every((o) => o.querySelector('app-icon svg') !== null)).toBe(true);
  });

  it('shows the value written by the form', async () => {
    host.control.setValue('music');
    await render();

    const selected = options().filter((o) => o.getAttribute('aria-checked') === 'true');
    expect(selected.map((o) => o.getAttribute('aria-label'))).toEqual(['Music']);
  });

  it('writes the clicked icon to the form', async () => {
    options()[1]?.click();
    await render();

    expect(host.control.value).toBe('book');
  });

  it('keeps one tab stop', async () => {
    expect(options().filter((o) => o.tabIndex === 0)).toHaveLength(1);

    host.control.setValue('heart');
    await render();

    expect(options().filter((o) => o.tabIndex === 0)).toEqual([options()[11]]);
  });

  it('arrows move the selection and the focus, wrapping at the end', async () => {
    host.control.setValue('heart');
    await render();

    key(11, 'ArrowRight');
    await render();

    expect(host.control.value).toBe('water');
    expect(document.activeElement).toBe(options()[0]);
  });

  it('is read-only when disabled', async () => {
    host.control.setValue('book');
    host.control.disable();
    await render();

    options()[0]?.click();
    await render();

    expect(options().every((o) => o.disabled)).toBe(true);
    expect(host.control.value).toBe('book');
  });

  it('marks the control as touched when focus leaves the group', async () => {
    options()[0]?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await render();

    expect(host.control.touched).toBe(true);
  });
});
