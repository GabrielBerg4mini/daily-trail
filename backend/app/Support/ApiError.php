<?php

namespace App\Support;

use App\Enums\ErrorCode;
use Illuminate\Http\JsonResponse;

/**
 * Monta o corpo de erro padrão do contrato: { message, code, errors? }.
 * Único lugar que conhece esse formato; o resto do código só pede "um erro X".
 */
final class ApiError
{
    /**
     * @param  array<string, list<string>>  $errors  erros por campo (só nos 422 de validação)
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
