import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProgressRing, type ProgressRingSize } from './progress-ring';

@Component({
  imports: [ProgressRing],
  template: `<app-progress-ring [done]="done()" [total]="total()" [size]="size()" />`,
})
class HostComponent {
  readonly done = signal(3);
  readonly total = signal(5);
  readonly size = signal<ProgressRingSize>('md');
}

describe('ProgressRing', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const bar = () => {
    const found = root.querySelector<HTMLElement>('[role="progressbar"]');
    if (!found) throw new Error('progressbar not rendered');
    return found;
  };
  const arc = () => {
    const found = root.querySelector<SVGCircleElement>('.progress-ring__value');
    if (!found) throw new Error('arc not rendered');
    return found;
  };
  /** Fraction of the circle that is NOT drawn (0 = full ring, 1 = empty). */
  const hidden = () => {
    const offset = Number(arc().getAttribute('stroke-dashoffset'));
    const length = Number(arc().getAttribute('stroke-dasharray'));
    return offset / length;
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

  describe('accessibility', () => {
    it('is a progressbar with min, max and current value', () => {
      expect(bar().getAttribute('aria-valuemin')).toBe('0');
      expect(bar().getAttribute('aria-valuemax')).toBe('5');
      expect(bar().getAttribute('aria-valuenow')).toBe('3');
    });

    it('says the progress in words, not only in numbers', () => {
      expect(bar().getAttribute('aria-valuetext')).toBe('3 of 5 habits done');
    });

    it('is named', () => {
      expect(bar().getAttribute('aria-label')).toBe('Daily progress');
    });

    it('uses the singular for one habit', async () => {
      host.done.set(1);
      host.total.set(1);
      await render();

      expect(bar().getAttribute('aria-valuetext')).toBe('1 of 1 habit done');
    });
  });

  describe('arc', () => {
    it.each([
      [0, 5, 1],
      [1, 4, 0.75],
      [5, 5, 0],
    ])('with %s of %s done leaves %s of the circle undrawn', async (done, total, expected) => {
      host.done.set(done);
      host.total.set(total);
      await render();

      expect(hidden()).toBeCloseTo(expected, 5);
    });

    it('shows an empty ring when there are no habits, never NaN', async () => {
      host.done.set(0);
      host.total.set(0);
      await render();

      expect(hidden()).toBe(1);
      expect(bar().getAttribute('aria-valuemax')).toBe('0');
    });

    it('clamps a value above the total to a full ring', async () => {
      host.done.set(9);
      host.total.set(5);
      await render();

      expect(hidden()).toBe(0);
      expect(bar().getAttribute('aria-valuenow')).toBe('5');
    });

    it('clamps a negative value to an empty ring', async () => {
      host.done.set(-2);
      await render();

      expect(hidden()).toBe(1);
      expect(bar().getAttribute('aria-valuenow')).toBe('0');
    });
  });

  describe('label', () => {
    it('shows done/total in the center', () => {
      expect(root.querySelector('.progress-ring__label')?.textContent?.trim()).toBe('3/5');
    });

    it('hides the center label from screen readers (the progressbar already says it)', () => {
      expect(root.querySelector('.progress-ring__label')?.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('look', () => {
    it('marks the complete state', async () => {
      expect(bar().classList).not.toContain('progress-ring--complete');

      host.done.set(5);
      await render();

      expect(bar().classList).toContain('progress-ring--complete');
    });

    it.each<ProgressRingSize>(['sm', 'md', 'lg'])('applies the %s size modifier', async (size) => {
      host.size.set(size);
      await render();

      expect(bar().classList).toContain(`progress-ring--${size}`);
    });

    it('does not mark an empty day as complete', async () => {
      host.done.set(0);
      host.total.set(0);
      await render();

      expect(bar().classList).not.toContain('progress-ring--complete');
    });
  });
});
