import { TestBed } from '@angular/core/testing';

import { NotificationService } from '../notifications/notification.service';
import { NotificationHost } from './notification-host';

describe('NotificationHost', () => {
  function render() {
    const fixture = TestBed.createComponent(NotificationHost);
    fixture.detectChanges();
    return fixture;
  }

  it('shows nothing when there are no notifications', () => {
    const fixture = render();

    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-toast')).toHaveLength(0);
  });

  it('renders each notification of the service as a toast, errors as alerts', () => {
    const service = TestBed.inject(NotificationService);
    service.error('Your session has expired. Please sign in again.');
    service.success('Saved.');
    const fixture = render();

    const toasts = (fixture.nativeElement as HTMLElement).querySelectorAll('app-toast');
    expect(toasts).toHaveLength(2);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Your session has expired');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="status"]')?.textContent,
    ).toContain('Saved.');
  });

  it('removes a toast from the service when it is dismissed', () => {
    const service = TestBed.inject(NotificationService);
    service.info('Hello');
    const fixture = render();

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();
    fixture.detectChanges();

    expect(service.items()).toHaveLength(0);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-toast')).toHaveLength(0);
  });
});
