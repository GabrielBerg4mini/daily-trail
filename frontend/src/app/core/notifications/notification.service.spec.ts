import { TestBed } from '@angular/core/testing';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    service = TestBed.inject(NotificationService);
  });

  it('começa sem mensagens', () => {
    expect(service.items()).toEqual([]);
  });

  it('acumula mensagens com tipo e texto, cada uma com um id próprio', () => {
    const a = service.error('Falhou');
    const b = service.success('Salvo');

    expect(a).not.toBe(b);
    expect(service.items()).toEqual([
      { id: a, kind: 'error', message: 'Falhou' },
      { id: b, kind: 'success', message: 'Salvo' },
    ]);
  });

  it('remove só a mensagem dispensada', () => {
    const a = service.info('Um');
    service.info('Dois');

    service.dismiss(a);

    expect(service.items().map((n) => n.message)).toEqual(['Dois']);
  });

  it('limpa todas as mensagens', () => {
    service.info('Um');
    service.error('Dois');

    service.clear();

    expect(service.items()).toEqual([]);
  });
});
