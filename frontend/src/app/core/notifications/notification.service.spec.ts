import { TestBed } from '@angular/core/testing';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    service = TestBed.inject(NotificationService);
  });

  it('starts with no messages', () => {
    expect(service.items()).toEqual([]);
  });

  it('accumulates messages with a kind and text, each with its own id', () => {
    const a = service.error('Failed');
    const b = service.success('Saved');

    expect(a).not.toBe(b);
    expect(service.items()).toEqual([
      { id: a, kind: 'error', message: 'Failed' },
      { id: b, kind: 'success', message: 'Saved' },
    ]);
  });

  it('removes only the dismissed message', () => {
    const a = service.info('One');
    service.info('Two');

    service.dismiss(a);

    expect(service.items().map((n) => n.message)).toEqual(['Two']);
  });

  it('clears all messages', () => {
    service.info('One');
    service.error('Two');

    service.clear();

    expect(service.items()).toEqual([]);
  });
});
