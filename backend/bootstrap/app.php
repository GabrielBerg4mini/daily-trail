<?php

use App\Enums\ErrorCode;
use App\Support\ApiError;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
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

        // A Policy that denies "as not found" (RN-06: someone else's habit) reaches here already turned
        // into a plain HttpException with status 404 (Laravel converts it before the renderers run).
        // It must look exactly like an id that does not exist, so the existence of the resource is not revealed.
        $exceptions->render(fn (HttpExceptionInterface $e, Request $request) => $isApi($request) && $e->getStatusCode() === 404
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

        // Keeps the `Allow` header so the client knows which methods exist on the route.
        $exceptions->render(fn (MethodNotAllowedHttpException $e, Request $request) => $isApi($request)
            ? ApiError::response(
                ErrorCode::MethodNotAllowed,
                'Method not allowed.',
                405,
                headers: $e->getHeaders(),
            )
            : null);

        // Catch-all, registered LAST (the first renderer that answers wins). Whatever reaches it is
        // unexpected or unmapped, so the body is generic: Laravel's own JSON would carry the message,
        // file, line and trace when APP_DEBUG=true. The exception is still reported to the log.
        $exceptions->render(function (Throwable $e, Request $request) use ($isApi) {
            // A response already built by the code (abort(response), redirects...) is not an error.
            if (! $isApi($request) || $e instanceof HttpResponseException) {
                return null;
            }

            if ($e instanceof HttpExceptionInterface && $e->getStatusCode() < 500) {
                return ApiError::response(
                    ErrorCode::RequestRejected,
                    'The request could not be processed.',
                    $e->getStatusCode(),
                    headers: $e->getHeaders(),
                );
            }

            return ApiError::response(
                ErrorCode::InternalError,
                'Internal server error.',
                $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 500,
                headers: $e instanceof HttpExceptionInterface ? $e->getHeaders() : [],
            );
        });
    })->create();
