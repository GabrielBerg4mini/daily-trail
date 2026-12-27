<?php

use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Contrato (OpenAPI, schema Error): every API error is { message, code, errors? }
// and the front end decides by `code`, never by `message`.

it('returns 401 UNAUTHENTICATED in the standard format when the token is missing', function () {
    $this->getJson('/api/auth/me')
        ->assertUnauthorized()
        ->assertExactJson([
            'message' => 'Unauthenticated.',
            'code' => 'UNAUTHENTICATED',
        ]);
});

it('returns 404 NOT_FOUND in the standard format for a nonexistent route', function () {
    $this->getJson('/api/does-not-exist')
        ->assertNotFound()
        ->assertExactJson([
            'message' => 'Resource not found.',
            'code' => 'NOT_FOUND',
        ]);
});

it('returns 422 VALIDATION_ERROR with per-field errors', function () {
    Route::middleware('api')->post('/api/_test/validation', function (Request $request) {
        $request->validate(['name' => ['required', 'string', 'min:2']]);
    });

    $this->postJson('/api/_test/validation', [])
        ->assertUnprocessable()
        ->assertJsonPath('code', 'VALIDATION_ERROR')
        ->assertJsonPath('message', 'The given data is invalid.')
        ->assertJsonStructure(['message', 'code', 'errors' => ['name']]);
});

it('returns 429 TOO_MANY_REQUESTS with the Retry-After header', function () {
    Route::middleware(['api', 'throttle:2,1'])->get('/api/_test/limit', fn () => ['ok' => true]);

    $this->getJson('/api/_test/limit')->assertOk();
    $this->getJson('/api/_test/limit')->assertOk();

    $response = $this->getJson('/api/_test/limit')
        ->assertStatus(429)
        ->assertExactJson([
            'message' => 'Too many attempts. Please wait a minute.',
            'code' => 'TOO_MANY_REQUESTS',
        ]);

    expect((int) $response->headers->get('Retry-After'))->toBeGreaterThanOrEqual(1);
});

it('does not alter responses outside /api', function () {
    $this->get('/nonexistent-web-route')->assertNotFound();
});

it('returns 401 in the standard format even without the Accept: application/json header', function () {
    // Clients such as curl, proxies or apps may not ask for JSON. Laravel would try to redirect
    // to a web login page that does not exist in this API (500 error "Route [login] not defined").
    $this->get('/api/auth/me')
        ->assertUnauthorized()
        ->assertExactJson([
            'message' => 'Unauthenticated.',
            'code' => 'UNAUTHENTICATED',
        ]);
});

it('returns 401 in the standard format for an invalid token, without the Accept header', function () {
    $this->withHeaders(['Authorization' => 'Bearer nonexistent-token'])
        ->get('/api/auth/me')
        ->assertUnauthorized()
        ->assertJsonPath('code', 'UNAUTHENTICATED');
});

// Security backlog: an unexpected failure must not leak internals, not even with APP_DEBUG=true
// (a misconfigured production would otherwise send the trace, file paths and SQL to the client).

it('returns 500 INTERNAL_ERROR without any internals even when APP_DEBUG is true', function () {
    config(['app.debug' => true]);
    Route::middleware('api')->get('/api/_test/boom', function () {
        throw new RuntimeException('SQLSTATE secret: password=hunter2 at /var/www/html/app/Secret.php');
    });

    $response = $this->getJson('/api/_test/boom')
        ->assertStatus(500)
        ->assertExactJson([
            'message' => 'Internal server error.',
            'code' => 'INTERNAL_ERROR',
        ]);

    expect($response->getContent())
        ->not->toContain('hunter2')
        ->not->toContain('SQLSTATE')
        ->not->toContain('/var/www')
        ->not->toContain('trace')
        ->not->toContain('RuntimeException');
});

it('still reports the unexpected exception to the log, only the response is generic', function () {
    Route::middleware('api')->get('/api/_test/boom', function () {
        throw new RuntimeException('visible only in the log');
    });
    $reported = [];
    $this->app->make(ExceptionHandler::class)
        ->reportable(function (Throwable $e) use (&$reported) {
            $reported[] = $e->getMessage();
        })->stop();

    $this->getJson('/api/_test/boom')->assertStatus(500);

    expect($reported)->toBe(['visible only in the log']);
});

it('returns 405 METHOD_NOT_ALLOWED in the standard format and keeps the Allow header', function () {
    $this->postJson('/api/auth/me')
        ->assertStatus(405)
        ->assertHeader('Allow')
        ->assertExactJson([
            'message' => 'Method not allowed.',
            'code' => 'METHOD_NOT_ALLOWED',
        ]);
});

it('does not leak internals for other HTTP errors either (e.g. 403) when APP_DEBUG is true', function () {
    config(['app.debug' => true]);
    Route::middleware('api')->get('/api/_test/forbidden', fn () => abort(403, 'secret reason'));

    $response = $this->getJson('/api/_test/forbidden')->assertStatus(403);

    expect($response->json())->toHaveKeys(['message', 'code']);
    expect($response->getContent())
        ->not->toContain('trace')
        ->not->toContain('file')
        ->not->toContain('secret reason');
});
