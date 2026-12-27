<?php

namespace App\Http\Requests\Auth;

use App\Rules\MaxBytes;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower(trim($this->input('email')))]);
        }
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        // Only the shape is checked here. Whether the credentials are right is never said per field.
        return [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string', new MaxBytes(72)],
        ];
    }
}
