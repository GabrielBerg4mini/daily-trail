import { TestBed } from '@angular/core/testing';

import { TokenStorage } from './token-storage';

describe('TokenStorage', () => {
  let storage: TokenStorage;

  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(TokenStorage);
  });

  it('starts without a token', () => {
    expect(storage.get()).toBeNull();
  });

  it('stores and returns the token', () => {
    storage.set('abc123');
    expect(storage.get()).toBe('abc123');
  });

  it('stores the token in localStorage so it survives a page reload (C-03)', () => {
    storage.set('abc123');
    expect(localStorage.getItem('trilha.token')).toBe('abc123');
  });

  it('forgets the token when cleared (logout / expired session)', () => {
    storage.set('abc123');
    storage.clear();
    expect(storage.get()).toBeNull();
  });
});
