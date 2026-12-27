import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Limits the size in bytes, not in characters: bcrypt reads only the first 72 *bytes* of a password
 * (a password of 37 "é" has 37 characters and 74 bytes). The API enforces the same rule (`MaxBytes`).
 */
export function maxBytes(limit: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'string') return null;

    const actual = new TextEncoder().encode(value).length;
    return actual > limit ? { maxBytes: { limit, actual } } : null;
  };
}

/** Group validator: `password` and `passwordConfirmation` must be equal. Silent while the confirmation is empty. */
export const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password: unknown = group.get('password')?.value;
  const confirmation: unknown = group.get('passwordConfirmation')?.value;

  return confirmation === '' || password === confirmation ? null : { passwordsMismatch: true };
};
