import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import type { Color } from '../../models/api.types';
import { ColorPicker } from './color-picker';

@Component({
  imports: [ReactiveFormsModule, ColorPicker],
  template: `<app-color-picker label="Color" [formControl]="control" />`,
})
class HostComponent {
  readonly control = new FormControl<Color | null>(null);
}

const COLORS: Color[] = ['coral', 'mustard', 'olive', 'teal', 'blue', 'lilac'];

describe('ColorPicker', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const options = () => Array.from(root.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
  const checked = () => options().filter((o) => o.getAttribute('aria-checked') === 'true');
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

  it('is a named radiogroup with the 6 contract colors', () => {
    const group = root.querySelector('[role="radiogroup"]');

    expect(group?.getAttribute('aria-label')).toBe('Color');
    expect(options()).toHaveLength(6);
    expect(options().map((o) => o.getAttribute('aria-label'))).toEqual([
      'Coral', 'Mustard', 'Olive', 'Teal', 'Blue', 'Lilac',
    ]); // prettier-ignore
  });

  it('paints each option with its own color modifier', () => {
    COLORS.forEach((color, i) => {
      expect(options()[i]?.classList).toContain(`color-picker__option--${color}`);
    });
  });

  it('starts with nothing selected', () => {
    expect(checked()).toHaveLength(0);
  });

  it('shows the value written by the form', async () => {
    host.control.setValue('teal');
    await render();

    expect(checked().map((o) => o.getAttribute('aria-label'))).toEqual(['Teal']);
  });

  it('writes the clicked color to the form', async () => {
    options()[2]?.click();
    await render();

    expect(host.control.value).toBe('olive');
    expect(checked()).toHaveLength(1);
  });

  it('keeps one tab stop: the selected option, or the first when none is selected', async () => {
    expect(options().map((o) => o.tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);

    host.control.setValue('blue');
    await render();

    expect(options().map((o) => o.tabIndex)).toEqual([-1, -1, -1, -1, 0, -1]);
  });

  describe('keyboard', () => {
    it('arrows move the selection and the focus', async () => {
      host.control.setValue('coral');
      await render();

      key(0, 'ArrowRight');
      await render();

      expect(host.control.value).toBe('mustard');
      expect(document.activeElement).toBe(options()[1]);
    });

    it('wraps from the last to the first, and back', async () => {
      host.control.setValue('lilac');
      await render();

      key(5, 'ArrowRight');
      await render();
      expect(host.control.value).toBe('coral');

      key(0, 'ArrowLeft');
      await render();
      expect(host.control.value).toBe('lilac');
    });

    it('Home and End jump to the ends', async () => {
      host.control.setValue('olive');
      await render();

      key(2, 'End');
      await render();
      expect(host.control.value).toBe('lilac');

      key(5, 'Home');
      await render();
      expect(host.control.value).toBe('coral');
    });

    it('ignores other keys', async () => {
      host.control.setValue('olive');
      await render();

      key(2, 'a');
      await render();

      expect(host.control.value).toBe('olive');
    });
  });

  describe('disabled', () => {
    beforeEach(async () => {
      host.control.setValue('olive');
      host.control.disable();
      await render();
    });

    it('disables every option', () => {
      expect(options().every((o) => o.disabled)).toBe(true);
    });

    it('does not change the value by click or key', async () => {
      options()[0]?.click();
      key(2, 'ArrowRight');
      await render();

      expect(host.control.value).toBe('olive');
    });
  });

  it('marks the control as touched when focus leaves the group', async () => {
    expect(host.control.touched).toBe(false);

    options()[0]?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await render();

    expect(host.control.touched).toBe(true);
  });

  it('does not mark touched when focus moves between options', async () => {
    options()[0]?.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: options()[1] }),
    );
    await render();

    expect(host.control.touched).toBe(false);
  });
});
