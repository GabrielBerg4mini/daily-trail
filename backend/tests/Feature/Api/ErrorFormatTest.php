<?php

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
