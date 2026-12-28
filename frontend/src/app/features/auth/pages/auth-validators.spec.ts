import { FormControl, FormGroup } from '@angular/forms';

import { maxBytes, passwordsMatch } from './auth-validators';

describe('maxBytes', () => {
  const validator = maxBytes(72);

  it.each([['a'.repeat(72)], ['é'.repeat(36)], ['']])('accepts %#', (value) => {
    expect(validator(new FormControl(value))).toBeNull();
  });

  it.each([
    ['a'.repeat(73), 73],
    ['é'.repeat(37), 74],
  ])('rejects more than 72 bytes (%#)', (value, actual) => {
    expect(validator(new FormControl(value))).toEqual({ maxBytes: { limit: 72, actual } });
  });
});

describe('passwordsMatch', () => {
  const group = (password: string, confirmation: string) =>
    new FormGroup({
      password: new FormControl(password),
      passwordConfirmation: new FormControl(confirmation),
    });

  it('is valid when both are equal', () => {
    expect(passwordsMatch(group('correct-horse', 'correct-horse'))).toBeNull();
  });

  it('flags a difference', () => {
    expect(passwordsMatch(group('correct-horse', 'correct-hors'))).toEqual({
      passwordsMismatch: true,
    });
  });

  it('stays quiet while the confirmation is still empty (the field has its own "required")', () => {
    expect(passwordsMatch(group('correct-horse', ''))).toBeNull();
  });
});
