import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmptyState } from './empty-state';

@Component({
  imports: [EmptyState],
  template: `
    <app-empty-state title="No habits yet" [description]="description()">
      <button type="button" class="action">Create habit</button>
    </app-empty-state>
  `,
})
class HostComponent {
  readonly description = signal<string | null>('Create your first habit to start your trail.');
}

describe('EmptyState', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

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

  it('has a heading with the title', () => {
    const heading = root.querySelector('h2');

    expect(heading?.textContent?.trim()).toBe('No habits yet');
  });

  it('shows the description', () => {
    expect(root.querySelector('.empty-state__description')?.textContent).toContain('first habit');
  });

  it('omits the description paragraph when there is none', async () => {
    host.description.set(null);
    await render();

    expect(root.querySelector('.empty-state__description')).toBeNull();
  });

  it('projects the call to action', () => {
    expect(root.querySelector('.empty-state__action .action')?.textContent).toBe('Create habit');
  });

  it('draws a decorative illustration', () => {
    expect(root.querySelector('.empty-state__illustration')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });
});
