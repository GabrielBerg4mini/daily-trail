<?php

// O front (Angular em dev) roda em outra origem, então o navegador exige CORS.
// Só a origem do front pode chamar a API; qualquer outra não recebe permissão.

it('permite a origem do front no preflight', function () {
    $this->call('OPTIONS', '/api/up', server: [
        'HTTP_ORIGIN' => 'http://localhost:4200',
        'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
        'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization',
    ])
        ->assertSuccessful()
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:4200');
});

it('não dá permissão a outra origem', function () {
    // A biblioteca responde com a única origem permitida (o front). O navegador compara esse
    // valor com a origem da página e bloqueia. O que não pode acontecer é autorizar o invasor
    // ou liberar tudo com "*".
    $permitido = $this->call('OPTIONS', '/api/up', server: [
        'HTTP_ORIGIN' => 'http://site-malicioso.example',
        'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
    ])->headers->get('Access-Control-Allow-Origin');

    expect($permitido)
        ->not->toBe('http://site-malicioso.example')
        ->not->toBe('*');
});

it('deixa o front ler o Retry-After numa chamada de outra origem', function () {
    // Sem isso o navegador esconde o cabeçalho e a contagem regressiva do 429 não funciona.
    $this->call('GET', '/api/up', server: ['HTTP_ORIGIN' => 'http://localhost:4200'])
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:4200');

    $exposed = $this->call('GET', '/api/up', server: ['HTTP_ORIGIN' => 'http://localhost:4200'])
        ->headers->get('Access-Control-Expose-Headers');

    expect(strtolower((string) $exposed))->toContain('retry-after');
});
