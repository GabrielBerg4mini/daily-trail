<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Limits a string by its size in bytes, not in characters.
 *
 * Laravel's `max:` counts characters, but bcrypt reads only the first 72 *bytes*: a password of
 * 37 "é" has 37 characters and 74 bytes, so the last one would be silently ignored.
 */
class MaxBytes implements ValidationRule
{
    public function __construct(private readonly int $limit) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value) && strlen($value) > $this->limit) {
            $fail("The :attribute field must not be greater than {$this->limit} bytes.");
        }
    }
}
