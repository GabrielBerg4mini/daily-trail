<?php

// The front end (Angular in dev) runs on another origin, so the browser requires CORS.
// Only the front end origin may call the API; any other origin is not granted permission.

it('allows the front end origin on preflight', function () {
    $this->call('OPTIONS', '/api/up', server: [
        'HTTP_ORIGIN' => 'http://localhost:4200',
        'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
        'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization',
    ])
        ->assertSuccessful()
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:4200');
});

it('allows the production-like SPA origin (nginx on :4300) on preflight', function () {
    $this->call('OPTIONS', '/api/auth/login', server: [
        'HTTP_ORIGIN' => 'http://localhost:4300',
        'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type',
    ])
        ->assertSuccessful()
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:4300');
});

it('does not grant permission to another origin', function () {
    // The library answers with the only allowed origin (the front end). The browser compares that
    // value with the page origin and blocks the request. What must never happen is authorizing the attacker
    // or allowing everything with "*".
    $allowed = $this->call('OPTIONS', '/api/up', server: [
        'HTTP_ORIGIN' => 'http://site-malicioso.example',
        'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
    ])->headers->get('Access-Control-Allow-Origin');

    expect($allowed)
        ->not->toBe('http://site-malicioso.example')
        ->not->toBe('*');
});

it('lets the front end read Retry-After on a cross-origin call', function () {
    // Without this the browser hides the header and the 429 countdown does not work.
    $this->call('GET', '/api/up', server: ['HTTP_ORIGIN' => 'http://localhost:4200'])
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:4200');

    $exposed = $this->call('GET', '/api/up', server: ['HTTP_ORIGIN' => 'http://localhost:4200'])
        ->headers->get('Access-Control-Expose-Headers');

    expect(strtolower((string) $exposed))->toContain('retry-after');
});
