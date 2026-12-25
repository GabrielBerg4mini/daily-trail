import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Skeleton, type SkeletonVariant } from './skeleton';

@Component({
  imports: [Skeleton],
  template: `<app-skeleton [variant]="variant()" />`,
})
class HostComponent {
  readonly variant = signal<SkeletonVariant>('line');
}

describe('Skeleton', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const block = () => {
    const found = root.querySelector<HTMLElement>('.skeleton');
    if (!found) throw new Error('skeleton not rendered');
    return found;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('is a line by default', () => {
    expect(block().classList).toContain('skeleton--line');
  });

  it.each<SkeletonVariant>(['line', 'card'])('applies the %s variant', (variant) => {
    host.variant.set(variant);
    fixture.detectChanges();

    expect(block().classList).toContain(`skeleton--${variant}`);
  });

  it('is decorative: hidden from assistive technology (the page announces the loading)', () => {
    expect(block().getAttribute('aria-hidden')).toBe('true');
  });
});
