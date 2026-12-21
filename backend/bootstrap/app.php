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
        // Pure API: there is no web login page to redirect unauthenticated users to.
        // Returning null makes `auth` throw AuthenticationException, which becomes the contract's 401.
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Only API calls (/api/*) or calls that ask for JSON use the contract's error format.
        $isApi = fn (Request $request): bool => $request->is('api/*') || $request->expectsJson();

        $exceptions->shouldRenderJsonWhen($isApi);

        // Each render() returns null when it is not an API call, and Laravel follows the default path.
        $exceptions->render(fn (AuthenticationException $e, Request $request) => $isApi($request)
            ? ApiError::response(ErrorCode::Unauthenticated, 'Unauthenticated.', 401)
            : null);

        // Also covers ModelNotFoundException, which Laravel converts into NotFoundHttpException.
        $exceptions->render(fn (NotFoundHttpException $e, Request $request) => $isApi($request)
            ? ApiError::response(ErrorCode::NotFound, 'Resource not found.', 404)
            : null);

        $exceptions->render(fn (ValidationException $e, Request $request) => $isApi($request)
            ? ApiError::response(
                ErrorCode::ValidationError,
                'The given data is invalid.',
                422,
                $e->errors(),
            )
            : null);

        // Keeps the exception headers (Retry-After and X-RateLimit-*).
        $exceptions->render(fn (TooManyRequestsHttpException $e, Request $request) => $isApi($request)
            ? ApiError::response(
                ErrorCode::TooManyRequests,
                'Too many attempts. Please wait a minute.',
                429,
                headers: $e->getHeaders(),
            )
            : null);
    })->create();
