<?php

namespace App\Support;

use App\Enums\ErrorCode;
use Illuminate\Http\JsonResponse;

/**
 * Builds the contract's standard error body: { message, code, errors? }.
 * The only place that knows this format; the rest of the code just asks for "an X error".
 */
final class ApiError
{
    /**
     * @param  array<string, list<string>>  $errors  per-field errors (only on validation 422s)
     * @param  array<string, string>  $headers
     */
    public static function response(
        ErrorCode $code,
        string $message,
        int $status,
        array $errors = [],
        array $headers = [],
    ): JsonResponse {
        $body = ['message' => $message, 'code' => $code->value];

        if ($errors !== []) {
            $body['errors'] = $errors;
        }

        return response()->json($body, $status, $headers);
    }
}
