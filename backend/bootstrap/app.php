<?php

use App\Enums\ErrorCode;
use App\Support\ApiError;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/api/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // API pura: não existe página web de login para onde redirecionar quem não está autenticado.
        // Retornar null faz o `auth` lançar AuthenticationException, que vira o 401 do contrato.
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Só as chamadas da API (/api/*) ou que pedem JSON usam o formato de erro do contrato.
        $isApi = fn (Request $request): bool => $request->is('api/*') || $request->expectsJson();

        $exceptions->shouldRenderJsonWhen($isApi);

        // Cada render() devolve null quando não é API, e o Laravel segue o caminho padrão.
        $exceptions->render(fn (AuthenticationException $e, Request $request) => $isApi($request)
            ? ApiError::response(ErrorCode::Unauthenticated, 'Não autenticado.', 401)
            : null);

        // Também cobre ModelNotFoundException, que o Laravel converte em NotFoundHttpException.
        $exceptions->render(fn (NotFoundHttpException $e, Request $request) => $isApi($request)
            ? ApiError::response(ErrorCode::NotFound, 'Recurso não encontrado.', 404)
            : null);

        $exceptions->render(fn (ValidationException $e, Request $request) => $isApi($request)
            ? ApiError::response(
                ErrorCode::ValidationError,
                'Os dados informados são inválidos.',
                422,
                $e->errors(),
            )
            : null);

        // Mantém os cabeçalhos da exceção (Retry-After e X-RateLimit-*).
        $exceptions->render(fn (TooManyRequestsHttpException $e, Request $request) => $isApi($request)
            ? ApiError::response(
                ErrorCode::TooManyRequests,
                'Muitas tentativas. Aguarde um minuto.',
                429,
                headers: $e->getHeaders(),
            )
            : null);
    })->create();
