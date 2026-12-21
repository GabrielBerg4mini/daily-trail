import { TestBed } from '@angular/core/testing';

import { TokenStorage } from './token-storage';

describe('TokenStorage', () => {
  let storage: TokenStorage;

  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(TokenStorage);
  });

  it('começa sem token', () => {
    expect(storage.get()).toBeNull();
  });

  it('guarda e devolve o token', () => {
    storage.set('abc123');
    expect(storage.get()).toBe('abc123');
  });

  it('guarda o token no localStorage, para sobreviver ao recarregar a página (C-03)', () => {
    storage.set('abc123');
    expect(localStorage.getItem('trilha.token')).toBe('abc123');
  });

  it('esquece o token ao limpar (logout / sessão expirada)', () => {
    storage.set('abc123');
    storage.clear();
    expect(storage.get()).toBeNull();
  });
});
