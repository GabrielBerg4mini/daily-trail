<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Contrato (OpenAPI, schema Error): todo erro da API é { message, code, errors? }
// e o front decide pelo `code`, nunca pela `message`.

it('devolve 401 UNAUTHENTICATED no formato padrão quando falta o token', function () {
    $this->getJson('/api/user')
        ->assertUnauthorized()
        ->assertExactJson([
            'message' => 'Não autenticado.',
            'code' => 'UNAUTHENTICATED',
        ]);
});

it('devolve 404 NOT_FOUND no formato padrão para uma rota inexistente', function () {
    $this->getJson('/api/nao-existe')
        ->assertNotFound()
        ->assertExactJson([
            'message' => 'Recurso não encontrado.',
            'code' => 'NOT_FOUND',
        ]);
});

it('devolve 422 VALIDATION_ERROR com os erros por campo', function () {
    Route::middleware('api')->post('/api/_test/validacao', function (Request $request) {
        $request->validate(['name' => ['required', 'string', 'min:2']]);
    });

    $this->postJson('/api/_test/validacao', [])
        ->assertUnprocessable()
        ->assertJsonPath('code', 'VALIDATION_ERROR')
        ->assertJsonPath('message', 'Os dados informados são inválidos.')
        ->assertJsonStructure(['message', 'code', 'errors' => ['name']]);
});

it('devolve 429 TOO_MANY_REQUESTS com o cabeçalho Retry-After', function () {
    Route::middleware(['api', 'throttle:2,1'])->get('/api/_test/limite', fn () => ['ok' => true]);

    $this->getJson('/api/_test/limite')->assertOk();
    $this->getJson('/api/_test/limite')->assertOk();

    $resposta = $this->getJson('/api/_test/limite')
        ->assertStatus(429)
        ->assertExactJson([
            'message' => 'Muitas tentativas. Aguarde um minuto.',
            'code' => 'TOO_MANY_REQUESTS',
        ]);

    expect((int) $resposta->headers->get('Retry-After'))->toBeGreaterThanOrEqual(1);
});

it('não altera respostas fora de /api', function () {
    $this->get('/rota-web-inexistente')->assertNotFound();
});

it('devolve 401 no formato padrão mesmo sem o cabeçalho Accept: application/json', function () {
    // Clientes como curl, proxies ou apps podem não pedir JSON. O Laravel tentaria redirecionar
    // para uma página de login web que não existe nesta API (erro 500 "Route [login] not defined").
    $this->get('/api/user')
        ->assertUnauthorized()
        ->assertExactJson([
            'message' => 'Não autenticado.',
            'code' => 'UNAUTHENTICATED',
        ]);
});

it('devolve 401 no formato padrão para token inválido, sem o cabeçalho Accept', function () {
    $this->withHeaders(['Authorization' => 'Bearer token-que-nao-existe'])
        ->get('/api/user')
        ->assertUnauthorized()
        ->assertJsonPath('code', 'UNAUTHENTICATED');
});
