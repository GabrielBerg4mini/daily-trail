<?php

use App\Models\User;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;

// Convenção C-04: demais rotas autenticadas = 60 requisições por minuto, por usuário.

beforeEach(function () {
    Route::middleware(['api', 'auth:sanctum', 'throttle:api'])
        ->get('/api/_test/autenticada', fn () => ['ok' => true]);
});

it('bloqueia a 61ª requisição do mesmo usuário no mesmo minuto', function () {
    Sanctum::actingAs(User::factory()->create());

    foreach (range(1, 60) as $tentativa) {
        $this->getJson('/api/_test/autenticada')->assertOk();
    }

    $this->getJson('/api/_test/autenticada')
        ->assertStatus(429)
        ->assertJsonPath('code', 'TOO_MANY_REQUESTS')
        ->assertHeader('Retry-After');
});

it('conta o limite por usuário: outro usuário não é afetado', function () {
    Sanctum::actingAs(User::factory()->create());
    foreach (range(1, 61) as $tentativa) {
        $this->getJson('/api/_test/autenticada');
    }

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/_test/autenticada')->assertOk();
});
