<?php

use App\Models\User;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;

// Convention C-04: all other authenticated routes = 60 requests per minute, per user.

beforeEach(function () {
    Route::middleware(['api', 'auth:sanctum', 'throttle:api'])
        ->get('/api/_test/authenticated', fn () => ['ok' => true]);
});

it('blocks the 61st request from the same user within the same minute', function () {
    Sanctum::actingAs(User::factory()->create());

    foreach (range(1, 60) as $attempt) {
        $this->getJson('/api/_test/authenticated')->assertOk();
    }

    $this->getJson('/api/_test/authenticated')
        ->assertStatus(429)
        ->assertJsonPath('code', 'TOO_MANY_REQUESTS')
        ->assertHeader('Retry-After');
});

it('counts the limit per user: another user is not affected', function () {
    Sanctum::actingAs(User::factory()->create());
    foreach (range(1, 61) as $attempt) {
        $this->getJson('/api/_test/authenticated');
    }

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/_test/authenticated')->assertOk();
});
